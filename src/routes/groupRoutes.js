// src/routes/groupRoutes.js
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import multer from "multer";
import {
  createGroup,
  getAllGroups,
  getMyGroups,
  getGroup,
  addMember,
  joinGroup,
  leaveGroup,
  searchGroupsByLocation,
  searchGroupsByName,
  checkMembership,
  getMembers,
  removeMember,
  generateInviteLink,
  reportGroup,
  getGroupsByUser
} from "../controllers/groupController.js";


const router = express.Router();

// ================= MULTER SETUP =================
const storage = multer.memoryStorage(); // or diskStorage if you prefer
const upload = multer({ storage });

//  GROUP LIST & CREATION
router.get("/", protect, getAllGroups);
router.get("/my", protect, getMyGroups);

//  Add multer middleware to parse FormData for image
router.post("/", protect, upload.single("image"), createGroup);

//  OPEN ONE GROUP + MEMBERS
router.get("/:id", protect, getGroup);
router.get("/:id/members", protect, getMembers);

router.get('/user/:id', protect, getGroupsByUser)


//  ADD & REMOVE MEMBERS
router.post("/:id/add", protect, addMember);
router.post("/:id/remove", protect, removeMember);

//  JOIN & LEAVE
router.post("/:id/join", protect, joinGroup);
router.post("/:id/leave", protect, leaveGroup);

//  INVITE LINK
router.get("/:id/invite-link", protect, generateInviteLink);

// SEARCH ROUTES
router.get("/search/location", protect, searchGroupsByLocation);
router.get("/search/name", protect, searchGroupsByName);

// CHECK MEMBERSHIP
router.get("/:id/check", protect, checkMembership);

router.post("/:id/report", protect, reportGroup);

// ================= GROUP POSTS (TEMP EMPTY RESPONSE) =================
router.get("/:id/posts", protect, async (req, res) => {
  try {
    const groupId = req.params.id;

    // For now just return an empty list so the frontend stops breaking
    return res.status(200).json({
      groupId,
      posts: [], // later you can pull messages or media here
    });
  } catch (error) {
    return res.status(500).json({ message: "Error loading group posts", error });
  }
});



export default router;
