import asyncHandler from "express-async-handler";
import User from "../models/User.js";
import { generateToken } from "../utils/generateToken.js";
import cloudinary from "../config/cloudinary.js";
import crypto from "crypto";
import Group from "../models/Group.js";


// @desc   Register new user
// @route  POST /api/auth/register
// @access Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, phone, password, username } = req.body;

  if (!phone || !password) {
    res.status(400);
    throw new Error("Phone number and password required");
  }

  // Check if phone already exists
  const existing = await User.findOne({ phone });
  if (existing) {
    res.status(400);
    throw new Error("Phone number already registered");
  }

  const user = await User.create({ name, phone, username, password });
  const token = generateToken({ id: user._id });

  res.json({ token, user: { ...user.toObject(), password: undefined } });
});

// @desc   Login user
// @route  POST /api/auth/login
// @access Public
export const loginUser = asyncHandler(async (req, res) => {
  const { phone, password } = req.body;

const user = await User.findOne({ phone }).select("+password");
  if (!user) {
    res.status(401);
    // throw new Error("Invalid credentials");
  }

  const matched = await user.matchPassword(password);
  if (!matched) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  const token = generateToken({ id: user._id });
  res.json({ token, user: { ...user.toObject(), password: undefined } });
});


export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // ⬇ COUNT GROUPS
  const createdGroups = await Group.countDocuments({ admin: user._id }); 
  const joinedGroups = await Group.countDocuments({ members: user._id });

  const userObj = user.toObject();

// Normalize location
if (!userObj.location) {
  userObj.location = { name: 'Unknown', isGenerated: false };
} else if (typeof userObj.location === 'string') {
  userObj.location = { name: userObj.location, isGenerated: true };
}

res.json({
  user: {
    ...userObj,
    createdGroups,
    joinedGroups,
  },
});

});


export const updateAccountSettings = asyncHandler(async (req, res) => {
  const { name, username, bio, phone, location, verified } = req.body
  const user = await User.findById(req.user._id)

  if (!user) {
    res.status(404)
    throw new Error("User not found")
  }

  if (username && username !== user.username) {
    const exists = await User.findOne({ username })
    if (exists) {
      res.status(400)
      throw new Error("Username already taken")
    }
  }

  if (phone && phone !== user.phone) {
  const exists = await User.findOne({
    phone,
    _id: { $ne: user._id },
  })
  if (exists) {
    throw new Error("Phone number already taken")
  }
}


  user.name = name ?? user.name
  user.username = username ?? user.username
  user.bio = bio ?? user.bio
  user.phone = phone ?? user.phone

  if (location) {
      if (!user.location) user.location = {}    //  initialize location if missing
  user.location.name = location
  user.location.isGenerated = true
}

  user.verified = verified ?? user.verified

  await user.save()

  const createdGroups = await Group.countDocuments({ admin: user._id })
  const joinedGroups = await Group.countDocuments({ members: user._id })

  res.json({
    user: {
      ...user.toObject(),
      createdGroups,
      joinedGroups,
      password: undefined,
    },
  })
})


// @desc Upload avatar
// @route POST /api/auth/avatar
// @access Private
export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file && !req.body.avatarBase64) {
    res.status(400);
    throw new Error("No avatar provided");
  }

  let result;
  if (req.file) {
    result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream({ folder: "avatars" }, (err, r) =>
        err ? reject(err) : resolve(r)
      );
      uploadStream.end(req.file.buffer);
    });
  } else {
    result = await cloudinary.uploader.upload(req.body.avatarBase64, { folder: "avatars" });
  }

  const user = await User.findById(req.user._id);
  user.avatar = result.secure_url;
  await user.save();
res.json({
  message: "Avatar updated",
  user: {
    ...user.toObject(),
    password: undefined,
  },
});
});

// @desc   Forgot password (OTP)
// @route  POST /api/auth/forgot-password
// @access Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { phone } = req.body;

  if (!phone) {
    res.status(400);
    throw new Error("Phone number is required");
  }

  const user = await User.findOne({ phone });
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  user.resetOTP = otp;
  user.resetOTPExpire = Date.now() + 5 * 60 * 1000; // 5 minutes

  await user.save();

  // 🔔 TODO: send OTP via SMS (Termii / Twilio)
  res.json({
    message: "OTP sent successfully",
    otp, // ❌ REMOVE IN PRODUCTION
  });
});



// @desc   Reset password (OTP)
// @route  POST /api/auth/reset-password
// @access Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { phone, otp, password } = req.body;

  if (!phone || !otp || !password) {
    res.status(400);
    throw new Error("Phone, OTP, and new password are required");
  }

  const user = await User.findOne({
    phone,
    resetOTP: otp,
    resetOTPExpire: { $gt: Date.now() },
  });

  if (!user) {
    res.status(400);
    throw new Error("Invalid or expired OTP");
  }

  user.password = password;
  user.resetOTP = undefined;
  user.resetOTPExpire = undefined;

  await user.save();

  res.json({ message: "Password reset successful" });
});

