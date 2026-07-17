// src/utils/upload.js
import multer from "multer";
import cloudinary from "../config/cloudinary.js";
import { v4 as uuidv4 } from "uuid";
import streamifier from "streamifier";
import path from "path";
import fs from "fs";

// ================================================
// 1️⃣ Existing memory storage for images (Cloudinary)
// ================================================
const storage = multer.memoryStorage();
export const upload = multer({ storage });

// helper to upload buffer to Cloudinary
export function uploadBufferToCloudinary(buffer, folder = "chatme") {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

// ================================================
// 2️⃣ Disk storage for large files (videos)
// ================================================
const uploadDir = "./uploads";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

export const videoUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max
});
