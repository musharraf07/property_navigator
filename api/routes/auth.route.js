import express from "express";
import { limit } from "../utils/authLimit.js";
import { signup, signin, currentSession, signOut } from "../controllers/auth.controller.js";
import { verifyToken } from "../utils/verifyUser.js";

const router = express.Router();


router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.post("/signup", limit, signup);
router.post("/signin", limit, signin);
router.get("/session", (req, res, next) => {
  if (!req.cookies.access_token) return res.json(null);
  next();
}, verifyToken, currentSession);
router.post("/signout", signOut);

export default router;
