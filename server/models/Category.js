import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true, trim: true },
    icon: { type: String, default: "alert-circle", trim: true },
    color: { type: String, default: "#475569", trim: true },
    isActive: { type: Boolean, default: true },
});

export default mongoose.model("Category", categorySchema);