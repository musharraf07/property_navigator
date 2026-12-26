import bcrypt from "bcryptjs";
import { errorHandler } from "./error.js";

export function validateEmail(email) {
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw errorHandler(400, "Enter a valid email address.");
  }
  return email.trim();
}

export function hashNewPassword(value) {
  if (typeof value !== "string" || value.trim().length < 12 || Buffer.byteLength(value) > 72) {
    throw errorHandler(400, "Use a password with at least 12 characters and at most 72 bytes.");
  }
  return bcrypt.hash(value, 10);
}
