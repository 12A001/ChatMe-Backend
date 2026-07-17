// src/controllers/postController.js
import asyncHandler from "express-async-handler";
import Post from "../models/Post.js";
// import User from "../models/User.js";
import cloudinary from "../config/cloudinary.js";
import fs from "fs";
import path from "path";
import { videoUpload } from "../utils/upload.js"; 


// GET /api/posts/feed?page=1
export const getFeed = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = 20;
  const skip = (page - 1) * limit;

  const posts = await Post.find()
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("author", "name username avatar");

  const data = posts.map((p) => {
    const likedByMe = Array.isArray(p.likedBy) && p.likedBy.some(id => id.toString() === req.user._id.toString());
    return {
      ...p.toObject(),
      liked: likedByMe,
      likes: p.likes || 0,
      commentsCount: p.commentsCount || 0,
    };
  });

  const total = await Post.countDocuments();
  res.json({
    posts: data,
    nextPage: data.length === limit ? page + 1 : null,
    hasMore: skip + data.length < total,
  });
});

// GET /api/posts/user/:userId
export const getUserPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find({ author: req.params.userId }).sort({ createdAt: -1 });
  res.json(posts);
});

// POST /api/posts  (create post)
export const createPost = asyncHandler(async (req, res) => {
  const { text, media = [] } = req.body;

  // Require either text or media
  if ((!text || text.trim() === '') && (!Array.isArray(media) || media.length === 0)) {
    res.status(400);
    throw new Error("Post must include text or media");
  }

  const post = await Post.create({
    author: req.user._id,
    text,
    media,
  });

  const populated = await post.populate("author", "name username avatar").execPopulate?.() ?? post;

  const io = req.app.get("io");
  io?.emit("new-post", populated);

  res.status(201).json(populated);
});



// POST /api/posts/upload
export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error("No file provided");
  }

  const isVideo = req.file.mimetype.startsWith("video/");
  const isImage = req.file.mimetype.startsWith("image/");

  try {
    // ================= IMAGE =================
    if (isImage) {
      const result = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "posts",
            resource_type: "auto",
          },
          (err, r) => (err ? reject(err) : resolve(r))
        );
        uploadStream.end(req.file.buffer);
      });

      return res.json({ url: result.secure_url });
    }

    // ================= VIDEO =================
    if (isVideo) {
      const uploadsDir = "./uploads";
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir);
      }

      const tempPath = path.join(
        uploadsDir,
        `${Date.now()}-${req.file.originalname}`
      );

      fs.writeFileSync(tempPath, req.file.buffer);

      const result = await cloudinary.uploader.upload(tempPath, {
        folder: "posts",
        resource_type: "video",
      });

      fs.unlinkSync(tempPath);

      return res.json({ url: result.secure_url });
    }

    // ================= UNKNOWN =================
    res.status(400).json({ message: "Unsupported file type" });
  } catch (err) {
    console.error("UPLOAD ERROR:", err);
    res.status(500).json({
      message: "Upload failed",
      error: err.message,
    });
  }
});


// POST /api/posts/:id/like
export const likePost = asyncHandler(async (req, res) => {
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { likedBy: req.user._id }, $inc: { likes: 1 } },
    { new: true }
  ).lean();

  if (!post) return res.status(404).json({ message: "Post not found" });

  const liked = Array.isArray(post.likedBy) && post.likedBy.some(id => id.toString() === req.user._id.toString());

  res.json({ likes: post.likes || 0, liked });
});

// POST /api/posts/:id/unlike
export const unlikePost = asyncHandler(async (req, res) => {
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $pull: { likedBy: req.user._id }, $inc: { likes: -1 } },
    { new: true }
  ).lean();

  if (!post) return res.status(404).json({ message: "Post not found" });

  const liked = Array.isArray(post.likedBy) && post.likedBy.some(id => id.toString() === req.user._id.toString());
  res.json({ likes: post.likes || 0, liked });
});




// GET /api/posts/:id/comments
export const getComments = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).populate("comments.user", "name avatar");
  if (!post) { res.status(404); throw new Error("Post not found"); }
  res.json(post.comments ?? []);
});

// POST /api/posts/:id/comments
export const addComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || text.trim() === '') {
    res.status(400); throw new Error("Comment text required");
  }

  const post = await Post.findById(req.params.id);
  if (!post) { res.status(404); throw new Error("Post not found"); }

  const comment = { user: req.user._id, text };
  post.comments.push(comment);
  post.commentsCount = post.comments.length;
  await post.save();

  const populatedComment = await post.populate({
    path: "comments.user",
    select: "name avatar"
  });

  // return only the latest comment
  res.status(201).json(populatedComment.comments.slice(-1)[0]);
});

export const likeComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.postId);
  if (!post) return res.status(404).json({ message: "Post not found" });

  const comment = post.comments.find(c => c._id.toString() === req.params.commentId);
  if (!comment) return res.status(404).json({ message: "Comment not found" });

  if (!comment.likedBy.includes(req.user._id)) {
    comment.likedBy.push(req.user._id);
    comment.likes = comment.likedBy.length;
    await post.save();
  }

  res.json({ likes: comment.likes, liked: true });
});

export const unlikeComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.postId);
  if (!post) return res.status(404).json({ message: "Post not found" });

  const comment = post.comments.find(c => c._id.toString() === req.params.commentId);
  if (!comment) return res.status(404).json({ message: "Comment not found" });

  comment.likedBy = comment.likedBy.filter(u => u.toString() !== req.user._id.toString());
  comment.likes = comment.likedBy.length;
  await post.save();

  res.json({ likes: comment.likes, liked: false });
});

