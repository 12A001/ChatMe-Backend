// src/controllers/groupController.js
import asyncHandler from "express-async-handler";
import Group from "../models/Group.js";
import cloudinary from "../config/cloudinary.js"; // your cloudinary config
import streamifier from "streamifier";
import GroupReport from "../models/GroupReport.js";

// ================= CREATE GROUP WITH IMAGE =================
export const createGroup = asyncHandler(async (req, res) => {
  const { name, description, location } = req.body;

  if (!name) {
    res.status(400);
    throw new Error("Group name is required");
  }

  let imageUrl = null;

  if (req.file) {
    try {
      const streamUpload = (buffer) => {
        return new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "groups", resource_type: "image" },
            (error, result) => {
              if (result) resolve(result);
              else reject(error);
            }
          );
          streamifier.createReadStream(buffer).pipe(stream);
        });
      };

      const result = await streamUpload(req.file.buffer);
      imageUrl = result.secure_url;
    } catch (err) {
      console.error("Image upload failed:", err);
      res.status(500);
      throw new Error("Failed to upload group image");
    }
  }

  const group = await Group.create({
    name,
    description,
    location,
    image: imageUrl,
    owner: req.user._id,
    members: [req.user._id],
  });

  // Return consistent group data
res.status(201).json({
  ...group._doc,
  avatar: imageUrl,             // frontend expects this key
  ownerId: req.user._id,        // helpful for checking admin on frontend
  members: group.members,       // keep members
});
});

// ================= GET ALL GROUPS =================
export const getAllGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find()
    .sort({ createdAt: -1 })
    .select("name description location members owner image createdAt") // include image
    .populate("owner", "name avatar username"); // optional, get owner info
  res.json(groups);
});


// ================= GET MY GROUPS =================
export const getMyGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find({ members: req.user._id });
  res.json(groups);
});

// ================= GET SINGLE GROUP WITH FULL MEMBER DATA =================
export const getGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id)
    .populate("owner", "name phone username avatar")
    .populate("members", "name phone username avatar");

  if (!group) return res.status(404).json({ message: "Group not found" });

  res.json({
    ...group._doc,
    ownerId: group.owner?._id,         // so the frontend can check admin easily
    avatar: group.image || group.avatar // handle multiple keys
  });
});


// ================= ADD MEMBER =================
export const addMember = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  const { userId } = req.body;

  if (!group) {
    return res.status(404).json({ message: "Group not found" });
  }

  // Only group owner can add members
  if (group.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Only the group owner can add members" });
  }

  // Check if user is already in the group
  const alreadyMember = group.members.some(
    (member) => member.toString() === userId.toString()
  );

  if (alreadyMember) {
    return res.status(400).json({ message: "User already exists in this group" });
  }

  // Add user
  group.members.push(userId);
  await group.save();

  return res.json({ success: true, message: "Member added successfully", group });
});


// ================= JOIN GROUP =================
export const joinGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) { res.status(404); throw new Error("Group not found"); }
  if (!group.members.includes(req.user._id)) group.members.push(req.user._id);
  await group.save();
  res.json({ ok: true });
});

// ================= LEAVE GROUP =================
export const leaveGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) { res.status(404); throw new Error("Group not found"); }
  group.members = group.members.filter(m => m.toString() !== req.user._id.toString());
  await group.save();
  res.json({ ok: true });
});

// =======================================
// NEW FEATURES: MEMBERS & INVITE LINK
// =======================================

// SHOW MEMBERS
export const getMembers = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id).populate(
    "members",
    "name phone username avatar"
  );

  if (!group) return res.status(404).json({ message: "Group not found" });

  res.json(group.members);
});

// REMOVE MEMBER (OWNER ONLY)
export const removeMember = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  const { userId } = req.body;

  if (!group) { res.status(404); throw new Error("Group not found"); }

  if (group.owner.toString() !== req.user._id.toString()) {
    res.status(403); throw new Error("Only the group owner can remove members");
  }

  group.members = group.members.filter((m) => m.toString() !== userId.toString());
  await group.save();

  res.json({ success: true, message: "User removed from group" });
});

// GENERATE INVITE LINK (OWNER)
export const generateInviteLink = asyncHandler(async (req, res) => {
  const groupId = req.params.id;
  const group = await Group.findById(groupId);

  if (!group) return res.status(404).json({ message: "Group not found" });

  if (group.owner.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Only the owner can generate invites" });
  }

  const inviteLink = `${process.env.FRONTEND_URL}/join-group/${groupId}`;
  res.json({ inviteLink });
});

// SEARCH GROUPS BY LOCATION
export const searchGroupsByLocation = asyncHandler(async (req, res) => {
  const { location } = req.query;
  if (!location) return res.status(400).json({ message: "Location is required" });

  const groups = await Group.find({ location: { $regex: location, $options: "i" } });
  res.json(groups);
});

// SEARCH GROUPS BY NAME
export const searchGroupsByName = asyncHandler(async (req, res) => {
  const { name } = req.query;
  if (!name) return res.status(400).json({ message: "Name is required" });

  const groups = await Group.find({ name: { $regex: name, $options: "i" } });
  res.json(groups);
});

// CHECK MEMBERSHIP
export const checkMembership = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);
  if (!group) return res.status(404).json({ message: "Group not found" });

  const isMember = group.members.some((m) => m.toString() === req.user._id.toString());
  res.json({ isMember });
});

//New report group controller
export const reportGroup = asyncHandler(async (req, res) => {
  const { id } = req.params; // group ID
  const { reason } = req.body;

  if (!reason || reason.trim() === "") {
    res.status(400);
    throw new Error("Reason for reporting is required");
  }

  // Check if group exists
  const group = await Group.findById(id);
  if (!group) {
    res.status(404);
    throw new Error("Group not found");
  }
   // Prevent duplicate reports from same user
  const existing = await GroupReport.findOne({
    groupId: id,
    reporterId: req.user._id,
  });
  if (existing) return res.status(400).json({ message: "You already reported this group" });


  // Save report
  const report = await GroupReport.create({
    groupId: id,
    reporterId: req.user._id,
    reason,
  });

  res.status(201).json({ success: true, report });
});

export const getGroupsByUser = async (req, res) => {
  try {
    const userId = req.params.id
    const groups = await Group.find({ members: userId })
    res.status(200).json(groups)
  } catch (err) {
    console.error("Error fetching user groups:", err)
    res.status(500).json({ message: "Failed to fetch user groups" })
  }
}
