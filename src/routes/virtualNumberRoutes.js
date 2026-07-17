// src/routes/virtualNumberRoutes.js
import express from "express";
import { getVirtualNumber } from "../controllers/virtualNumberController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, getVirtualNumber);

export default router;
