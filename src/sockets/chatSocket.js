import Message from "../models/Message.js";

const onlineUsers = new Set();

export const chatSocket = (io) => {
  io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    //  USER JOINS PERSONAL ROOM (CRITICAL)
    socket.on("join-user", (userId) => {
      if (!userId) return;

      socket.join(String(userId));
      onlineUsers.add(String(userId));

      console.log("User joined personal room:", userId);

      io.emit("user-online", String(userId));
      socket.emit("presence-sync", [...onlineUsers]);
    });

    //  JOIN CHAT ROOM
    socket.on("join-room", (roomId) => {
      if (!roomId) return;

      socket.join(String(roomId));
      console.log("Socket joined chat room:", roomId);
    });

    
   //  SEND MESSAGE (media ready)
socket.on("send-message", async (msg) => {
  const chatId = msg.chat || msg.conversationId;
  if (!chatId) return;

  try {
    // Save message to DB (text + optional media)
    const savedMsg = await Message.create({
      chat: chatId,
      sender: msg.senderId,
      text: msg.text || "",
      media: msg.media || null, // <-- supports image/audio
      readBy: [],
    });

  const payload = {
  _id: savedMsg._id,
  conversationId: chatId,
  senderId: String(savedMsg.sender),
  text: savedMsg.text,
  media: savedMsg.media || null,
  createdAt: savedMsg.createdAt,
}


    // 1 Emit to chat room (for users in the chat)
  io.to(String(chatId)).emit("receive-message", payload)

if (msg.receiverId) {
  io.to(String(msg.receiverId)).emit("receive-message", payload)
}


  } catch (err) {
    console.error("send-message error:", err);
  }
});


    //  MARK MESSAGES AS READ
    socket.on("mark-read", async ({ chatId, userId }) => {
      if (!chatId || !userId) return;

      await Message.updateMany(
        { chat: chatId, sender: { $ne: userId }, read: false },
        { $set: { read: true } }
      );

      io.to(String(chatId)).emit("messages-read", { chatId, userId });
    });

    //  DISCONNECT
    socket.on("disconnect", () => {
      // We don’t know userId unless client told us
      console.log("Socket disconnected:", socket.id);
    });
  });
};

export const isUserOnline = (userId) =>
  onlineUsers.has(String(userId));
