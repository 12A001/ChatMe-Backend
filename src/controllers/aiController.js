import asyncHandler from "express-async-handler";
import { askChatMe } from "../ai/chatmeAI.js";

// @desc   Ask ChatMe a question
// @route  POST /api/ai/ask
// @access Public (or you can make it protected later)
export const askChatMeController = asyncHandler(async (req, res) => {
  const { message } = req.body;

  if (!message || typeof message !== "string") {
    res.status(400);
    throw new Error("Message is required");
  }

  const reply = await askChatMe(message);
  res.json({ reply });
});
