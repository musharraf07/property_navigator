import { hashNewPassword, validateEmail } from "../utils/account.js";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import { errorHandler } from "../utils/error.js";
import { clearSession, publicUser, readSession, startSession } from "../utils/verifyUser.js";

const dummyHash = bcrypt.hashSync(randomBytes(32).toString("hex"), 10);

export async function signup(req, res, next) {
  const { username, email, password } = req.body;
  if (![username, email, password].every(value => typeof value === "string" && value.trim())) {
    return next(errorHandler(400, "Username, email and password are required."));
  }
  try {
    const hashed = await hashNewPassword(password);
    await User.create({ username: username.trim(), email: validateEmail(email), password: hashed });
    res.status(200).json("User created successfully.");
  } catch (error) {
    if (error.code === 11000) return next(errorHandler(409, "That username or email is already registered."));
    next(error);
  }
}

export async function signin(req, res, next) {
  const { email, password } = req.body;
  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return next(errorHandler(400, "Email and password are required."));
  }
  try {
    const user = await User.findOne({ email: email.trim() }).select("+password");
    const valid = await bcrypt.compare(password, user?.password || dummyHash);
    if (!user || !valid) {
      return next(errorHandler(401, "Incorrect email or password."));
    }
    await startSession(res, user);
  } catch (error) {
    next(error);
  }
}

export function currentSession(req, res) {
  res.json(publicUser(req.user));
}

export async function signOut(req, res, next) {
  try {
    const session = readSession(req);
    if (session) {
      await User.updateOne(session, { $pull: { sessionIds: session.sessionIds } }, { timestamps: false });
    }
    clearSession(res);
    res.json("Signed out.");
  } catch (error) {
    next(error);
  }
}
