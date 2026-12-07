import jwt from "jsonwebtoken";
import validator from "validator";
import config from "../config/index.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import { success, created } from "../utils/ApiResponse.js";
import User from "../models/User.js";

const MIN_PASSWORD = 8;
const ROLES = ["admin", "editor"];

const signToken = (id) => jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });

const setCookie = (res, token) => {
  res.cookie("token", token, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? "none" : "lax",
    maxAge: config.jwt.cookieExpiresDays * 24 * 60 * 60 * 1000,
  });
};

function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < MIN_PASSWORD) {
    throw ApiError.badRequest(`Password must be at least ${MIN_PASSWORD} characters`);
  }
}

/** Refuse a change that would leave nobody able to manage accounts. */
async function assertAnotherAdmin(exceptId) {
  const others = await User.countDocuments({ role: "admin", active: true, _id: { $ne: exceptId } });
  if (others === 0) {
    throw ApiError.badRequest("At least one active admin is required — add or promote another admin first");
  }
}

/** POST /auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw ApiError.badRequest("Email and password are required");

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user || !(await user.comparePassword(String(password)))) {
    throw ApiError.unauthorized("Incorrect email or password");
  }
  if (!user.active) throw ApiError.forbidden("This account has been disabled");

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user.id);
  setCookie(res, token);
  return success(res, { token, user: user.toJSON() }, "Signed in");
});

/** POST /auth/register — admin-only (create additional staff accounts). */
export const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").toLowerCase().trim();
  const { password } = req.body;
  const role = ROLES.includes(req.body.role) ? req.body.role : "editor";
  if (!name || !email || !password) throw ApiError.badRequest("Name, email and password are required");
  if (!validator.isEmail(email)) throw ApiError.badRequest("Please enter a valid email address");
  checkPassword(password);

  const exists = await User.findOne({ email });
  if (exists) throw ApiError.conflict("A user with that email already exists");

  const user = await User.create({ name, email, password, role });
  return created(res, { user: user.toJSON() }, "User created");
});

/** GET /auth/me */
export const me = asyncHandler(async (req, res) => success(res, req.user));

/** PATCH /auth/me — update own name / email. */
export const updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw ApiError.badRequest("Name cannot be empty");
    user.name = name;
  }
  if (req.body.email !== undefined) {
    const email = String(req.body.email).toLowerCase().trim();
    if (!validator.isEmail(email)) throw ApiError.badRequest("Please enter a valid email address");
    if (email !== user.email && (await User.exists({ email }))) {
      throw ApiError.conflict("Another account already uses that email");
    }
    user.email = email;
  }
  await user.save();
  return success(res, user, "Profile updated");
});

/** POST /auth/logout */
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token");
  return success(res, null, "Signed out");
});

/** PATCH /auth/password */
export const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw ApiError.badRequest("Current and new password are required");
  checkPassword(newPassword);

  const user = await User.findById(req.user.id).select("+password");
  if (!(await user.comparePassword(String(currentPassword)))) {
    throw ApiError.badRequest("Your current password is incorrect");
  }
  user.password = newPassword;
  await user.save();
  return success(res, null, "Password updated");
});

/* ----------------------------- Team accounts ----------------------------- */

/** GET /auth/users — admin only. */
export const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort("createdAt");
  return success(res, users);
});

/** PATCH /auth/users/:id — admin only: name, role, active, or a password reset. */
export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound("User not found");
  const isSelf = user.id === req.user.id;

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw ApiError.badRequest("Name cannot be empty");
    user.name = name;
  }
  if (req.body.role !== undefined) {
    if (!ROLES.includes(req.body.role)) throw ApiError.badRequest("Unknown role");
    if (user.role === "admin" && req.body.role !== "admin") await assertAnotherAdmin(user._id);
    user.role = req.body.role;
  }
  if (req.body.active !== undefined) {
    const active = Boolean(req.body.active);
    if (!active && isSelf) throw ApiError.badRequest("You cannot disable your own account");
    if (!active && user.role === "admin") await assertAnotherAdmin(user._id);
    user.active = active;
  }
  if (req.body.password !== undefined) {
    checkPassword(req.body.password);
    user.password = req.body.password;
  }
  await user.save();
  return success(res, user, "User updated");
});

/** DELETE /auth/users/:id — admin only, never yourself, never the last admin. */
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound("User not found");
  if (user.id === req.user.id) throw ApiError.badRequest("You cannot delete your own account");
  if (user.role === "admin") await assertAnotherAdmin(user._id);
  await user.deleteOne();
  return success(res, null, "User deleted");
});
