import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Category from "./models/Category.js";
import User from "./models/User.js";

const names = ["Theft", "Assault", "Vandalism", "Harassment", "Traffic", "Suspicious Activity", "Other"];
const staff = [
    ["admin", "Admin", process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD],
    ["authority", "Officer", process.env.SEED_AUTHORITY_EMAIL, process.env.SEED_AUTHORITY_PASSWORD],
];

await mongoose.connect(process.env.MONGO_URI);

for (const name of names) {
    await Category.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
}
console.log("Categories added");

for (const [role, name, email, password] of staff) {
    if (!email || !password || password.length < 8) {
        throw new Error(`Add the ${role} email and an 8+ character password to .env`);
    }
    const passwordHash = await bcrypt.hash(password, 10);
    await User.updateOne({ email }, { $set: { passwordHash }, $setOnInsert: { name, role } }, { upsert: true });
}
console.log("Staff accounts added");

await mongoose.disconnect();