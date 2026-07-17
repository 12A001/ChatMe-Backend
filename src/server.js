// server.js
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
// import streamRoutes from "./routes/streamRoutes.js";
// import { protect } from "./middleware/authMiddleware.js";

import postRoutes from "./routes/postRoutes.js";
import groupRoutes from "./routes/groupRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js"
import groupMessageRoutes from "./routes/groupMessageRoutes.js";
import virtualNumberRoutes from "./routes/virtualNumberRoutes.js";



dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Make io available everywhere
app.set("io", io);

// Middlewares
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/auth", authRoutes);
// app.use("/api/stream", streamRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api", uploadRoutes);
app.use("/api/group-messages", groupMessageRoutes);
app.use("/api/virtual-number", virtualNumberRoutes);




// Socket Events
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join-room", (chatId) => {
    socket.join(chatId);
  });

  socket.on("leave-room", (chatId) => {
    socket.leave(chatId);
  });

  // Delete message for everyone (sync)
  socket.on("delete-message", ({ chatId, messageId }) => {
    socket.to(chatId).emit("message-deleted", { chatId, messageId });
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});


// Start Server
const PORT = process.env.PORT || 3002;
server.listen(PORT, () => {
  console.log(`ChatMe backend running on port ${PORT}`);
});
