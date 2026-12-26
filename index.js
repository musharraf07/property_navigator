import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import userRouter from "./api/routes/user.routes.js";
import authRouter from "./api/routes/auth.route.js";
import listingRouter from "./api/routes/listing.route.js";
import postRouter from "./api/routes/post.route.js";
import cookieParser from "cookie-parser";
import path from "path";
import uploadRouter from "./api/routes/upload.route.js";
dotenv.config();
const mongo = process.env.MONGO;
if (!mongo || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("Configure MONGO and a random JWT_SECRET of at least 32 characters in the root .env file.");
}

const __dirname = path.resolve();

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      (["same-site", "cross-site"].includes(req.get("Sec-Fetch-Site")) ||
       (req.get("Origin") && ![`https://${req.get("host")}`, `http://${req.get("host")}`].includes(req.get("Origin"))))) {
    return res.status(403).json({ success: false, message: "Cross-origin request rejected." });
  }
  next();
});

mongoose.connect(mongo, { serverSelectionTimeoutMS: 10000 }).then(() => {
  console.log("MongoDB connected");
  const port = process.env.PORT || 3000;
  const host = process.env.NODE_ENV === "production" || process.env.RENDER ? "0.0.0.0" : "127.0.0.1";
  app.listen(port, host, () => console.log("Server listening on port", port));
}).catch(() => {
  console.error("MongoDB connection failed. Check MONGO, database access and network settings.");
  process.exitCode = 1;
});

app.use("/api/upload", uploadRouter);
app.use("/api/user", userRouter);
app.use("/api/auth", authRouter);
app.use("/api/listing", listingRouter);
app.use("/api/post", postRouter);

app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Unknown API route." }));

app.use(express.static(path.join(__dirname, "/client/dist")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "client", "dist", "index.html"));
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = statusCode >= 500 ? "Service unavailable. Please try again." : err.message;
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message,
  });
});
