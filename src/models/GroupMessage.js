// src/models/GroupMessage.js
import mongoose from "mongoose";

const GroupMessageSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: String,
  media: { url: String, type: String },
}, { timestamps: true });

const GroupMessage = mongoose.model("GroupMessage", GroupMessageSchema);
export default GroupMessage;
