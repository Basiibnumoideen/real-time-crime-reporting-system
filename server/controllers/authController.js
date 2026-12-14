import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const sendUser = (res, status, user) => {
    const { id, name, email, role } = user;
    const token = jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "1d" });
    res.status(status).json({ token, user: { id, name, email, role } });
};

export const register = async (req, res) => {
    const { name, email, phone, password } = req.body ?? {};
    if (typeof password !== "string" || password.length < 8) {
        return res.status(400).json({ message: "Password needs at least 8 characters" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, phone, passwordHash });
    sendUser(res, 201, user);
};

export const login = async (req, res) => {
    const { email, password } = req.body ?? {};
    const user = await User.findOne({
        email: String(email).toLowerCase().trim(),
        isActive: true,
    }).select("+passwordHash");

    if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
        return res.status(401).json({ message: "Invalid email or password" });
    }
    sendUser(res, 200, user);
};