// src/routes/postRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getFeed, getUserPosts, createPost, uploadMedia, likePost, unlikePost, getComments, addComment, likeComment, unlikeComment
} from "../controllers/postController.js";
import { upload } from "../utils/upload.js";

const router = express.Router();

router.get("/feed",protect, getFeed);
router.get("/user/:userId",protect, getUserPosts);
router.post("/", protect, createPost);
router.post("/upload", protect, upload.single("media"), uploadMedia);
router.post("/:id/like", protect, likePost);
router.post("/:id/unlike", protect, unlikePost);
router.get("/:id/comments", protect, getComments);
router.post("/:id/comments", protect, addComment);
router.post("/:postId/comments/:commentId/like", protect, likeComment);
router.post("/:postId/comments/:commentId/unlike", protect, unlikeComment);


export default router;
