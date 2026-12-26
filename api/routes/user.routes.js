import { limit } from "../utils/authLimit.js";
import express from "express";
import {
  deleteUser,
  getUserListings,
  updateUser,
  getUser,
  getAllUser,
  deleteUserbyAdmin,
  contactus,
} from "../controllers/user.controller.js";
import { verifyToken, requireAdmin } from "../utils/verifyUser.js";

const router = express.Router();
router.post("/update/:id", verifyToken, limit, updateUser);
router.delete("/delete/:id", verifyToken, limit, deleteUser);
router.get("/listings/:id", verifyToken, getUserListings);
router.get("/:id", verifyToken, getUser);

router.get("/getallusers/:id", verifyToken, requireAdmin, getAllUser);
router.delete("/deleteusers/:id", verifyToken, requireAdmin, deleteUserbyAdmin);

router.post("/contactus", contactus);

export default router;
