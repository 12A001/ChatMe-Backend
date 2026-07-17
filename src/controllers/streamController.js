// src/controllers/streamController.js
import { StreamChat } from "stream-chat";

const serverClient = StreamChat.getInstance(
  process.env.STREAM_API_KEY,
  process.env.STREAM_API_SECRET
);

export const getStreamToken = async (req, res) => {
  try {
    const user = req.user; // from auth middleware

    if (!user?._id) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    //  DO NOT upsert user here
    const token = serverClient.createToken(user._id.toString());

    res.json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        image: user.avatar || "",
      },
    });
  } catch (err) {
    console.error("Stream token error:", err);
    res.status(500).json({ message: "Failed to generate Stream token" });
  }
};
