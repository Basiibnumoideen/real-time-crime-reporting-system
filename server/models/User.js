import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, "Enter a valid email"] },
        phone: { type: String, trim: true },
        passwordHash: { type: String, required: true, select: false },
        role: { type: String, enum: ["citizen", "authority", "admin"], default: "citizen" },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

export default mongoose.model("User", userSchema);