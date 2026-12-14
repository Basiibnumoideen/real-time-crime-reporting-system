import mongoose from "mongoose";
import Category from "./models/Category.js";

const names = ["Theft", "Assault", "Vandalism", "Harassment", "Traffic", "Suspicious Activity", "Other"];

await mongoose.connect(process.env.MONGO_URI);

for (const name of names) {
    await Category.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
}

console.log("Categories added");
await mongoose.disconnect();