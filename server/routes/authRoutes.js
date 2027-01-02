import { Router } from "express";
import { login, register, updateProfile } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/me", protect, (req, res) =>
    res.json({
        id: req.user.id,
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone ?? "",
        role: req.user.role,
    })
);
router.patch("/me", protect, updateProfile);

export default router;
