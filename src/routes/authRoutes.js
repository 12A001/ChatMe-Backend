// src/routes/authRoutes.js
import express from "express";
import { registerUser, loginUser,forgotPassword, resetPassword, getMe, updateAccountSettings, uploadAvatar } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { forgotPasswordLimiter } from "../middleware/rateLimit.js";

import { upload } from "../utils/upload.js";

const router = express.Router();
  // PUBLIC ROUTES
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
router.post('/reset-password', resetPassword);

 // PROTECTED ROUTES
router.get("/me", protect, getMe);
router.put("/settings/account", protect, updateAccountSettings);
router.post("/avatar", protect, upload.single("avatar"), uploadAvatar);

export default router;
