import Message from "../models/Message.js";
import Chat from "../models/Chat.js";

// Send a message in a chat
export const sendMessage = async (req, res, next) => {
  try {
    const { chatId, text, media } = req.body;
    
 if (String(receiverId) === String(req.user._id)) {
  return res.status(400).json({ message: "Cannot message yourself" });
}

    // if (!chatId) {
    //   return res.status(400).json({ error: "chatId is required" });
    // }

    // Create message
    const message = await Message.create({
      chat: chatId,
      sender: req.user._id,
      text: text || "",
      media: media || null,
    });

    // Populate sender
    const populatedMessage = await message.populate(
      "sender",
      "name username avatar"
    );

    const chat = await Chat.findByIdAndUpdate(
      chatId,
      {
        lastMessage: message._id,
        updatedAt: new Date(),
      },
      { new: true }
    )
      .populate("participants", "name username avatar")
      .populate({
        path: "lastMessage",
        populate: {
          path: "sender",
          select: "name username avatar",
        },
      });

    // Emit to room
    const io = req.app.get("io");
    // io.to(chatId).emit("receive-message", populatedMessage);
//     io?.to(chat._id.toString()).emit("receive-message", {
//   _id: populated._id,
//   conversationId: chat._id.toString(),
//   senderId: populated.sender._id.toString(),
//   sender: populated.sender,
//   text: populated.text,
//   createdAt: populated.createdAt,
// });


    res.status(201).json(populatedMessage);
  } catch (err) {
    next(err);
  }
};


// Get all messages in a chat
export const getMessages = async (req, res, next) => {
  try {
    const { chatId } = req.params;

    if (!chatId) {
      return res.status(400).json({ error: "chatId is required" });
    }

    const messages = await Message.find({ chat: chatId })
      .sort({ createdAt: 1 })
      .populate("sender", "name username avatar");

    res.json(messages);
  } catch (err) {
    next(err);
  }
};

// Mark a message as read
export const markAsRead = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: "Message not found" });

    if (!message.readBy.includes(req.user._id)) {
      message.readBy.push(req.user._id);
      await message.save();
    }

    res.json({ success: true, readBy: message.readBy });
  } catch (err) {
    next(err);
  }
};
