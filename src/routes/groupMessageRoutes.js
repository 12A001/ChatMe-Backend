import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  sendGroupMessage,
  getGroupMessages,
} from "../controllers/groupMessageController.js";

const router = express.Router();

// Send a message to a group
router.post("/", protect, sendGroupMessage);

// Get messages for a group
router.get("/:groupId", protect, getGroupMessages);

export default router;
