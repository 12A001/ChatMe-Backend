import express from "express"
import multer from "multer"
import fs from "fs"
import { v2 as cloudinary } from "cloudinary"

const router = express.Router()

const upload = multer({ dest: "temp/" })

router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" })
    }

    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "chat_media",
    })

    // delete temp file
    fs.unlinkSync(req.file.path)

    return res.json({
      url: result.secure_url,
      type: req.file.mimetype.startsWith("image") ? "image" : "file",
    })
  } catch (err) {
    console.error("Upload error:", err)
    return res.status(500).json({ message: "Upload failed" })
  }
})

export default router
