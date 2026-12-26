import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { errorHandler } from "./error.js";

const lifetime = 8 * 60 * 60;
const cookie = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" || Boolean(process.env.RENDER),
  sameSite: "lax",
  path: "/",
});

export function publicUser(user) {
  const { _id, username, email, avatar, isAdmin } = user;
  return { _id, username, email, avatar, isAdmin };
}

export function clearSession(res) {
  res.clearCookie("access_token", cookie());
}

export async function startSession(res, account) {
  const sid = randomUUID();
  // Bound active sessions and avoid updating the profile timestamp on login.
  const user = await User.findOneAndUpdate(
    { _id: account._id, password: account.password },
    { $push: { sessionIds: { $each: [sid], $slice: -10 } } },
    { new: true, timestamps: false }
  ).select("username email avatar isAdmin");
  if (!user) throw errorHandler(401, "Please sign in again.");
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    algorithm: "HS256", jwtid: sid, expiresIn: lifetime,
  });
  res.cookie("access_token", token, { ...cookie(), maxAge: lifetime * 1000 });
  return res.json(publicUser(user));
}

export function readSession(req) {
  try {
    const claims = jwt.verify(req.cookies.access_token, process.env.JWT_SECRET, {
      algorithms: ["HS256"], maxAge: lifetime,
    });
    if (typeof claims.id !== "string" || !/^[a-f0-9]{24}$/.test(claims.id) ||
        typeof claims.jti !== "string" || !claims.exp) return null;
    return { _id: claims.id, sessionIds: claims.jti };
  } catch {
    return null;
  }
}

export async function verifyToken(req, res, next) {
  try {
    const session = readSession(req);
    const user = session && await User.findOne(session).select("username email avatar isAdmin");
    if (!user) return next(errorHandler(401, "Please sign in again."));
    // Look up current permissions so deleted accounts and revoked roles take effect.
    req.user = user;
    req.sessionFilter = session;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user?.isAdmin) return next(errorHandler(403, "Admin access required."));
  next();
}
