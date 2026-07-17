// src/controllers/chatController.js
import asyncHandler from "express-async-handler";
import Chat from "../models/Chat.js";
import Message from "../models/Message.js";
import User from "../models/User.js";

// GET conversations for user
export const getConversations = asyncHandler(async (req, res) => {
  const chats = await Chat.find({
    participants: req.user._id,
  })
    .populate("participants", "name username avatar phone country hasPaidPlan")
    .populate({
      path: "lastMessage",
      populate: {
        path: "sender",
        select: "name avatar phone country hasPaidPlan",
      },
    })
    .sort({ updatedAt: -1 });

  const response = chats.map(chat => {
    const newChat = chat.toObject();
    newChat.participants = newChat.participants.map(p => ({
      ...p,
      country: p.hasPaidPlan ? p.country : null
    }));
    if (newChat.lastMessage?.sender) {
      newChat.lastMessage.sender.country = newChat.lastMessage.sender.hasPaidPlan
        ? newChat.lastMessage.sender.country
        : null;
    }
    return newChat;
  });

  res.json(response);
});

// GET messages for conversation
export const getMessages = asyncHandler(async (req, res) => {
  const { conversationId } = req.params;

  // Check for valid ObjectId
  if (!conversationId || !conversationId.match(/^[0-9a-fA-F]{24}$/)) {
    res.status(400);
    throw new Error("Invalid conversation ID");
  }

  const messages = await Message.find({ chat: conversationId })
    .populate("sender", "name avatar phone country hasPaidPlan")
    .sort({ createdAt: 1 });

  const response = messages.map(msg => {
    const m = msg.toObject();
    m.sender.country = m.sender.hasPaidPlan ? m.sender.country : null;
    return m;
  });

  res.json(response);
});


// POST send message
export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, receiverId, message, media } = req.body;

  // BLOCK SELF-CHAT
  if (receiverId && receiverId.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error("You cannot chat with yourself");
  }

  let chat = null;

  // Get or create chat
  if (conversationId) {
    chat = await Chat.findById(conversationId);
  } else {
    chat = await Chat.findOne({
      participants: { $all: [req.user._id, receiverId] },
    });

    if (!chat) {
      chat = await Chat.create({
        participants: [req.user._id, receiverId],
      });
    }
  }

  let payload = null;

  // Only create message if there is text or media
  if ((message && message.trim() !== "") || media) {
    const msg = await Message.create({
      chat: chat._id,
      sender: req.user._id,
      text: message || null,
      media: media || null,
    });

    chat.lastMessage = msg._id;
    await chat.save();

    // Populate sender
    const populated = await msg.populate(
      "sender",
      "name avatar phone country hasPaidPlan"
    );

    const senderData = {
      ...populated.sender.toObject(),
      country: populated.sender.hasPaidPlan ? populated.sender.country : null,
    };

    payload = {
      _id: populated._id,
      conversationId: chat._id.toString(),
      senderId: populated.sender._id.toString(),
      sender: senderData,
      text: populated.text,
      media: populated.media || null,
      createdAt: populated.createdAt,
    };
  }

  // Emit to socket rooms if there is a message
  const io = req.app.get("io");
  if (io && payload) {
    chat.participants.forEach((userId) => {
      io.to(userId.toString()).emit("receive-message", payload);
    });
  }

  // Return conversationId (and message if it exists)
  res.status(201).json({
    conversationId: chat._id.toString(),
    ...(payload ? { message: payload } : {}),
  });
});


export const startOrGetChatController = asyncHandler(async (req, res) => {
  const { receiverId } = req.body

  if (!receiverId) {
    res.status(400)
    throw new Error('Receiver ID is required')
  }

  if (receiverId === req.user._id.toString()) {
    res.status(400)
    throw new Error("You cannot chat with yourself")
  }

  // Check if chat already exists
  let chat = await Chat.findOne({
    participants: { $all: [req.user._id, receiverId] },
  })

  if (!chat) {
    chat = await Chat.create({
      participants: [req.user._id, receiverId],
    })
  }

  res.status(200).json({
    conversationId: chat._id.toString(),
  })
})


// DELETE message for everyone
export const deleteMessageForEveryoneController = asyncHandler(async (req, res) => {
  const { chatId, messageId } = req.params;
  const userId = req.user._id;

  const message = await Message.findById(messageId);
  if (!message) {
    res.status(404);
    throw new Error("Message not found");
  }

  if (String(message.sender) !== String(userId)) {
    res.status(403);
    throw new Error("You can only delete your own messages for everyone");
  }

  // Option 1: Soft delete (recommended)
  message.text = "This message was deleted";
  message.media = null;
  message.deletedForEveryone = true; // optional flag
  await message.save();

  // Notify all participants via socket
  const chat = await Chat.findById(chatId);
  const io = req.app.get('io');
  if (io && chat) {
    chat.participants.forEach(id => {
      io.to(id.toString()).emit('message-deleted', { chatId, messageId });
    });
  }

  res.json({ success: true });
});


// MARK MESSAGES AS READ
export const markMessagesAsReadController = asyncHandler(async (req, res) => {
  const { chatId } = req.params;
  const userId = req.user._id;

  await Message.updateMany(
    { chat: chatId, sender: { $ne: userId }, read: false },
    { $set: { read: true } }
  );

  res.status(200).json({ success: true });
});
