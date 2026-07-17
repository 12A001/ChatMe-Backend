// src/routes/userRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  getProfile,
  updateProfile,
  searchUserByPhone,
  getUserById, 
} from "../controllers/userController.js";

const router = express.Router();

// Get your profile
router.get("/me", protect, getProfile);

// Update profile
router.put("/me", protect, updateProfile);

// Search users 
router.get("/search", protect, searchUserByPhone);
router.get("/:id", protect, getUserById);


export default router;
