// src/controllers/userController.js
import User from "../models/User.js";

// Get current logged-in user profile
export const getProfile = async (req, res, next) => {
  try {
    // Add a flag 'isMe' to indicate this is the logged-in user's profile
    const userObj = req.user.toObject({ virtuals: true });

// Normalize location
if (!userObj.location) {
  userObj.location = { name: 'Unknown', isGenerated: false };
} else if (typeof userObj.location === 'string') {
  userObj.location = { name: userObj.location, isGenerated: true };
}

userObj.isMe = true; // always true for their own profile
res.json({ user: userObj });

  } catch (err) {
    next(err);
  }
};

// Update user profile (username, avatar, number, bio, location)
export const updateProfile = async (req, res, next) => {
  try {
    const updates = {};

    // Update only fields that exist in the request
    if (req.body.username) updates.username = req.body.username;
    if (req.body.avatar) updates.avatar = req.body.avatar;
    if (req.body.phone) updates.phone = req.body.phone;
    if (req.body.bio) updates.bio = req.body.bio;

    // Update location safely as an object
    if (req.body.location) {
      updates.location = {
        name: req.body.location.name || req.body.location, // supports string or object
        isGenerated: req.body.location.isGenerated || false,
      };
    }

    // If phone is updated, reset virtualNumber to match
    if (updates.phone) {
      updates.virtualNumber = {
        full_number: updates.phone,
        country_code: "", // optional: extract if you store country code
        area_code: "",
        line_number: "",
        expires_at: null,
        is_premium: false,
      };
    }

    // Check if username is taken by another user
    if (updates.username) {
      const exists = await User.findOne({ username: updates.username, _id: { $ne: req.user._id } });
      if (exists) {
        return res.status(400).json({ error: "Username already taken" });
      }
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    res.json(user);
  } catch (err) {
    next(err);
  }
};

// GET /users/search?phone=1234567890

// If you also return other users, add a check:
export const searchUserByPhone = async (req, res) => {
  const { phone } = req.query;
  if (!phone) return res.status(400).json({ message: "Phone number required" });

  try {
    const user = await User.findOne({ phone }).select("_id name phone avatar");
    if (!user) return res.status(200).json({ message: "User not found" });

    // mark if this is the current user
    const userObj = user.toObject();
    userObj.isMe = user._id.equals(req.user._id);

    res.json({ user: userObj });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /users/:id  → fetch any user by ID
export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    const userObj = user.toObject();

    // Normalize location
    if (!userObj.location) {
      userObj.location = { name: 'Unknown', isGenerated: false };
    } else if (typeof userObj.location === 'string') {
      userObj.location = { name: userObj.location, isGenerated: true };
    }

    res.json({ user: userObj });
  } catch (err) {
    next(err);
  }
};

