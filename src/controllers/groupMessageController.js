import asyncHandler from "express-async-handler";
import GroupMessage from "../models/GroupMessage.js";
import Group from "../models/Group.js";

// @desc   Send a group message
// @route  POST /api/group-messages
// @access Private
export const sendGroupMessage = asyncHandler(async (req, res) => {
  const { groupId, text, media } = req.body;

  if (!groupId) {
    res.status(400);
    throw new Error("groupId is required");
  }

  const group = await Group.findById(groupId);
  if (!group) {
    res.status(404);
    throw new Error("Group not found");
  }

  const message = await GroupMessage.create({
    group: groupId,
    sender: req.user._id,
    text,
    media,
  });

  // Emit via Socket.IO if io is set
  const io = req.app.get("io");
  io?.to(groupId.toString()).emit("receive-group-message", message);

  res.status(201).json(message);
});

// @desc   Get all messages for a group
// @route  GET /api/group-messages/:groupId
// @access Private
export const getGroupMessages = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  const messages = await GroupMessage.find({ group: groupId })
    .sort({ createdAt: 1 })
    .populate("sender", "name avatar");

  res.json(messages);
});
