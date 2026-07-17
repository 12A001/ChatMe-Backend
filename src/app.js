import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import dotenv from "dotenv";
import http from "http";
import { Server as SocketIOServer } from "socket.io";

import aiRoutes from "./routes/aiRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import { askChatMe } from "./ai/chatmeAI.js"; // <-- AI integration

dotenv.config();

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = new SocketIOServer(server, {
  cors: {
    origin:
      process.env.NODE_ENV === "production"
        ? (process.env.CORS_ORIGINS || "").split(",").map(s => s.trim())
        : "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Make io accessible in routes/controllers
app.set("io", io);

// Security headers
app.use(helmet());

// Enable gzip compression
app.use(compression());

// Logging (dev only)
if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// CORS
const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production" ? allowedOrigins : true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

// Parse cookies and JSON
app.use(cookieParser());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Rate limiting for APIs
const apiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 80, // max requests per IP
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", apiLimiter);

// ROUTES
app.use("/api/ai", aiRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

// Health check
app.get("/health", (req, res) => res.json({ ok: true }));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);

  const response = { error: err.message || "Server Error" };
  if (process.env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }

  res.status(err.status || 500).json(response);
});

// Socket.IO events
io.on("connection", socket => {
  console.log(`User connected: ${socket.id}`);

  // Join a chat room
  socket.on("join-chat", chatId => {
    socket.join(chatId);
  });

  // Send message to a chat room
  socket.on("send-message", message => {
    io.to(message.chat).emit("receive-message", message);
  });

  // ChatMe AI - direct AI messages
  socket.on("chatme-message", async data => {
    const { message, chatId } = data;
    if (!message || !chatId) return;

    try {
      const replyText = await askChatMe(message);

      // Send AI reply to the same chat room
      io.to(chatId).emit("receive-message", {
        chat: chatId,
        sender: "ChatMe", // AI sender identifier
        text: replyText,
        media: null,
        readBy: [],
        createdAt: new Date(),
        _id: `ai-${Date.now()}`, // unique temporary ID
      });
    } catch (err) {
      console.error("ChatMe AI error:", err);
    }
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

export { app, server };
