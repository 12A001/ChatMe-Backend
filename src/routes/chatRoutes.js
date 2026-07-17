// src/routes/chatRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getConversations, getMessages, sendMessage, markMessagesAsReadController, deleteMessageForEveryoneController, startOrGetChatController } from "../controllers/chatController.js";

const router = express.Router();

router.get("/conversations", protect, getConversations);
router.get("/messages/:conversationId", protect, getMessages);
router.post("/messages", protect, sendMessage);
router.post('/:chatId/read', protect, markMessagesAsReadController);
router.post('/start-or-get', protect, startOrGetChatController)

// DELETE message for everyone
router.delete('/messages/:chatId/:messageId', protect, deleteMessageForEveryoneController);




export default router;
