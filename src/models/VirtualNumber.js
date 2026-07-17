// src/models/VirtualNumber.js
import mongoose from "mongoose";

const VirtualNumberSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  country_code: { type: String },
  area_code: { type: String },
  line_number: { type: String },
  full_number: { type: String, unique: true, index: true },
  expires_at: { type: Date },
  is_premium: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const VirtualNumber = mongoose.model("VirtualNumber", VirtualNumberSchema);
export default VirtualNumber;
