import express from "express";
import { verifyToken, requireAdmin } from "../utils/verifyUser.js";
import {
  create,
  deletepost,
  getposts,
  updatepost,
} from "../controllers/post.controller.js";
const router = express.Router();

router.post("/createpost", verifyToken, create);
router.get("/getposts", getposts);
router.delete("/deletepost/:postId/:userId", verifyToken, deletepost);
router.put('/updatepost/:postId/:userId', verifyToken, requireAdmin, updatepost)
export default router;
