import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { sendMessage, getMessages, markAsRead } from "../controllers/messageController.js";

const router = express.Router();

// Send a message
router.post("/", protect, sendMessage);

// Get all messages in a chat
router.get("/:chatId", protect, getMessages);

// Mark message as read
router.post("/:messageId/read", protect, markAsRead);

export default router;
