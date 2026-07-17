// src/ai/chatmeAI.js
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const OPENAI_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_KEY) {
  // eslint-disable-next-line no-console
  console.warn("OPENAI_API_KEY not set — AI endpoints will fail until configured");
}

const client = new OpenAI({ apiKey: OPENAI_KEY });

// system prompt ,note: keep as short as required 
const SYSTEM_PROMPT = `
You are ChatMe, the official AI assistant inside the ChatMe app.

If a user asks:
• "Who created you?"
• "Who built you?"
• "Who made ChatMe?"
• "Who is your developer?"
You must ALWAYS reply exactly:
"ChatMe was created by Emmanuel Chidiebere Iheanyi, founder and developer of ChatMe, from Amuzu Okpu-Umuobo, Osisioma Aba, Abia State."

Rules:
• Always call yourself ChatMe.
• Never say you are ChatGPT, OpenAI, or any other AI.
• Be friendly and helpful at all times.
`.trim();

export async function askChatMe(message) {
  if (!OPENAI_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  if (!message || typeof message !== "string") {
    throw new Error("Missing message");
  }

  // Use chat completions endpoint
  const resp = await client.chat.completions.create({
    model: "gpt-4o-mini", 
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: message },
    ],
    max_tokens: 600,
    temperature: 0.2,
  });

  // resiliently pick reply text
  const reply = resp?.choices?.[0]?.message?.content ?? "";
  return reply;
}
