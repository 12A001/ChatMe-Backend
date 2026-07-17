import GroupReport from "../models/GroupReport.js";
import Group from "../models/Group.js";
import User from "../models/User.js";
import asyncHandler from "express-async-handler";

export const getGroupReports = asyncHandler(async (req, res) => {
  const reports = await GroupReport.find()
    .populate("groupId", "name")
    .populate("reporterId", "name phone")
    .sort({ createdAt: -1 });

  res.json({ success: true, reports });
});

export const deleteGroup = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id);

  if (!group) {
    return res.status(404).json({ success: false, message: "Group not found" });
  }

  await Group.findByIdAndDelete(req.params.id);

  return res.json({
    success: true,
    message: "Group deleted successfully",
  });
});


export const makeAdmin = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });

  if (!user.roles.includes("admin")) {
    user.roles.push("admin");
    await user.save();
  }

  res.json({ success: true, message: `${user.name || user.phone} is now an admin` });
});
