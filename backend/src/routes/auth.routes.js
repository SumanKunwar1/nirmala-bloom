import { Router } from "express";
import {
  login,
  register,
  me,
  updateMe,
  logout,
  updatePassword,
  listUsers,
  updateUser,
  deleteUser,
} from "../controllers/auth.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/me", protect, me);
router.patch("/me", protect, updateMe);
router.patch("/password", protect, authLimiter, updatePassword);

// Team accounts — admins only.
router.post("/register", protect, authorize("admin"), register);
router.get("/users", protect, authorize("admin"), listUsers);
router.patch("/users/:id", protect, authorize("admin"), updateUser);
router.delete("/users/:id", protect, authorize("admin"), deleteUser);

export default router;
