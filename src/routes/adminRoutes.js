import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { superAdminMiddleware } from "../middleware/superAdminMiddleware.js";
import {
  getGroupReports,
  deleteGroup,
  makeAdmin
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect, superAdminMiddleware);

router.get("/group-reports", getGroupReports);  // View all reports
router.delete("/groups/:id", deleteGroup);      // Remove violating group
router.post("/users/:id/make-admin", makeAdmin); // Promote user to admin

export default router;
