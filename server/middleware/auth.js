import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
    let payload;
    try {
        payload = jwt.verify(req.headers.authorization?.split(" ")[1], process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ message: "Please log in" });
    }

    req.user = await User.findById(payload.id);
    if (!req.user?.isActive) return res.status(401).json({ message: "Please log in" });
    next();
};

export const authorize = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: "Not allowed" });
    next();
};

export const optionalAuth = (req, res, next) =>
    req.headers.authorization ? protect(req, res, next) : next();