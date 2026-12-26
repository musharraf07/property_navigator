import express from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { verifyToken } from "../utils/verifyUser.js";

const router = express.Router();
const maxBytes = 2 * 1024 * 1024;
const receive = multer({
  storage: multer.memoryStorage(),
  // Allow files exactly on the boundary even if the parser uses >=.
  limits: { fileSize: maxBytes + 1, files: 1, fields: 0, parts: 2 },
}).single("image");

function matchesFormat({ buffer, mimetype }) {
  switch (mimetype) {
    case "image/png":
      return buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
    case "image/jpeg":
      return buffer.subarray(0, 3).toString("hex") === "ffd8ff";
    case "image/webp":
      return buffer.toString("ascii", 0, 4) === "RIFF" &&
             buffer.toString("ascii", 8, 12) === "WEBP";
    default:
      return false;
  }
}

router.post("/", verifyToken, (req, res) => {
  const fail = (status, message) => res.status(status).json({ success: false, message });
  if (req.get("X-Requested-With") !== "PropertyNavigator")
    return fail(403, "Upload request rejected.");
  receive(req, res, (err) => {
    if (err?.code === "LIMIT_FILE_SIZE" || req.file?.size > maxBytes)
      return fail(413, "Each image must be 2 MB or smaller.");
    if (err || !req.file) return fail(400, "Select one image per request.");
    if (!matchesFormat(req.file)) return fail(415, "Choose a valid JPEG, PNG or WebP image.");

    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET)
      return fail(503, "Cloudinary is not configured on the server.");

    const options = {
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      resource_type: "image",
      allowed_formats: ["jpg", "jpeg", "png", "webp"],
      folder: "property-navigator/" + req.user.id,
      overwrite: false,
      timeout: 30000,
    };
    function complete(error, result) {
      if (res.headersSent) return;
      if (error?.http_code === 400) return fail(422, "Cloudinary rejected this image. Check the file and format.");
      if (error?.http_code === 401 || error?.http_code === 403)
        return fail(503, "Cloudinary authentication failed. Check server configuration.");
      if (error || !result?.secure_url) return fail(502, "Image storage is unavailable. Try again later.");
      res.status(201).json({ url: result.secure_url });
    }
    try {
      cloudinary.uploader.upload_stream(options, complete).on("error", complete).end(req.file.buffer);
    } catch (error) {
      complete(error);
    }
  });
});

export default router;
