import express from "express";
import { askChatMeController } from "../controllers/aiController.js";

const router = express.Router();

// POST /api/ai/ask
router.post("/ask", askChatMeController);

export default router;
