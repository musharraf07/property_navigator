import { errorHandler } from "../utils/error.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import Listing from "../models/listing.model.js";
import Contact from "../models/contact.model.js";
import { clearSession, publicUser, startSession } from "../utils/verifyUser.js";
import { hashNewPassword, validateEmail } from "../utils/account.js";

async function confirmIdentity(req) {
  const current = await User.findOne(req.sessionFilter).select("+password");
  if (!current || typeof req.body.currentPassword !== "string" ||
      !await bcrypt.compare(req.body.currentPassword, current.password)) {
    throw errorHandler(403, "Confirm your current password.");
  }
}

export async function updateUser(req, res, next) {
  if (req.user.id !== req.params.id) return next(errorHandler(403, "You can only update your own account."));
  try {
    const { username, email, password, avatar } = req.body;
    const fields = {};
    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) throw errorHandler(400, "Enter a username.");
      fields.username = username.trim();
    }
    if (avatar !== undefined) {
      if (typeof avatar !== "string" || !/^https?:\/\//i.test(avatar)) throw errorHandler(400, "Invalid avatar URL.");
      fields.avatar = avatar;
    }
    const changeEmail = email !== undefined && validateEmail(email) !== req.user.email;
    const sensitive = changeEmail || Boolean(password);
    if (sensitive) {
      await confirmIdentity(req);
      if (changeEmail) fields.email = email.trim();
      if (password) fields.password = await hashNewPassword(password);
      fields.sessionIds = [];
    }
    const updated = await User.findOneAndUpdate(req.sessionFilter, { $set: fields },
      { new: true, runValidators: true }).select("+password");
    if (!updated) throw errorHandler(401, "Please sign in again.");
    if (sensitive) await startSession(res, updated);
    else res.json(publicUser(updated));
  } catch (error) {
    if (error.code === 11000) return next(errorHandler(409, "That username or email is already registered."));
    next(error);
  }
}

export async function deleteUser(req, res, next) {
  if (req.user.id !== req.params.id) return next(errorHandler(403, "You can only delete your own account."));
  try {
    await confirmIdentity(req);
    await User.findOneAndDelete(req.sessionFilter);
    clearSession(res);
    res.json("User has been deleted!");
  } catch (error) {
    next(error);
  }
}

// deleteUserbyAdmin

export const deleteUserbyAdmin = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) throw errorHandler(403, "Use your profile to delete your own account.");
    await User.findByIdAndDelete(req.params.id);
    res.status(200).json("User has been deleted!");
  } catch (error) {
    next(error);
  }
};

export const getUserListings = async (req, res, next) => {
  if (req.user.id === req.params.id) {
    try {
      const listings = await Listing.find({ userRef: req.params.id });
      res.status(200).json(listings);
    } catch (error) {
      next(error);
    }
  } else {
    return next(errorHandler(401, "You can only view your own listings!"));
  }
};

export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("username email");

    if (!user) return next(errorHandler(404, "User not found!"));

    res.json(user);
  } catch (error) {
    next(error);
  }
};
// get all users by Admin
export const getAllUser = async (req, res, next) => {
  try {
    const users = await User.find().select("username email isAdmin createdAt");
    res.json(users);
  } catch (error) {
    next(error);
  }
};

export const contactus = async (req, res, next) => {
  try {
    const { name, email, message } = req.body ?? {};
    if (typeof name !== "string" || !name.trim())
      return next(errorHandler(400, "Enter your name."));
    if (typeof message !== "string" || !message.trim())
      return next(errorHandler(400, "Enter a message."));

    await Contact.create({
      name: name.trim(),
      email: validateEmail(email),
      message: message.trim(),
    });

    // Respond with success message
    res.status(200).json({
      success: true,
      message: "Contact information submitted successfully",
    });
  } catch (error) {
    next(error);
  }
};
