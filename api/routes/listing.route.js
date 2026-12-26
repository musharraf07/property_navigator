import express from "express";
import {
  createListing,
  deleteListing,
  updateListing,
  getListing,
  getListings,
  deleteListingByAdmin,
  getContacts,
  deletecontactByAmin,
} from "../controllers/listing.controller.js";
import { verifyToken, requireAdmin } from "../utils/verifyUser.js";

const router = express.Router();

function validateListing(req, res, next) {
  const data = req.body ?? {};
  function invalid(message) {
    return res.status(400).json({ success: false, message });
  }

  for (const field of ["name", "description", "address"]) {
    if (typeof data[field] !== "string" || !data[field].trim())
      return invalid("Enter a property " + field + ".");
    data[field] = data[field].trim();
  }
  if (data.name.length < 10 || data.name.length > 62)
    return invalid("Property name must contain 10 to 62 characters.");
  if (!["rent", "sale"].includes(data.type))
    return invalid("Choose sale or rent.");

  for (const field of ["offer", "parking", "furnished"]) {
    if (typeof data[field] !== "boolean")
      return invalid("Select a valid value for " + field + ".");
  }

  // React number inputs submit strings. Reject empty and nonnumeric values before conversion.
  function integer(value) {
    if (typeof value === "string" && /^\d+$/.test(value.trim()))
      value = Number(value);
    return Number.isSafeInteger(value) ? value : NaN;
  }
  for (const field of ["bedrooms", "bathrooms"]) {
    data[field] = integer(data[field]);
    if (!(data[field] >= 1 && data[field] <= 10))
      return invalid("Enter a whole number from 1 to 10 for " + field + ".");
  }
  data.regularPrice = integer(data.regularPrice);
  if (!(data.regularPrice >= 1000 && data.regularPrice <= 10000000))
    return invalid("Regular price must be a whole number from 1,000 to 10,000,000.");
  data.discountedPrice = data.offer ? integer(data.discountedPrice) : 0;
  if (data.offer && !(data.discountedPrice > 0 && data.discountedPrice < data.regularPrice))
    return invalid("Discounted price must be a positive whole number below the regular price.");

  const urls = data.imageUrls;
  if (!Array.isArray(urls) || urls.length < 1 || urls.length > 6 ||
      urls.some(url => typeof url !== "string" || !/^https?:\/\//i.test(url))) {
    return res.status(400).json({ message: "Provide 1 to 6 valid image URLs.", success: false });
  }
  next();
}

router.post("/create", verifyToken, validateListing, createListing);
router.delete("/delete/:id", verifyToken, deleteListing);
router.delete("/deletebyadmin/:id", verifyToken, requireAdmin, deleteListingByAdmin);
router.post("/update/:id", verifyToken, validateListing, updateListing);
router.get("/get/:id", getListing);
router.get("/get", getListings);
router.get("/getcontacts", verifyToken, requireAdmin, getContacts);
router.delete("/deletecontact/:id", verifyToken, requireAdmin, deletecontactByAmin);

export default router;
