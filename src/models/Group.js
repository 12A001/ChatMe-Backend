// src/models/Group.js
import mongoose from "mongoose";

const GroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  location: { type: String }, 
  image: { type: String },
  avatar: { type: String, default: "" }
}, { timestamps: true });

const Group = mongoose.model("Group", GroupSchema);
export default Group;
