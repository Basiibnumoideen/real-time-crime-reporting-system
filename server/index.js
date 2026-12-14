import express from "express";
import mongoose from "mongoose";            // new

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({ ok: true });
});

await mongoose.connect(process.env.MONGO_URI);   // new
console.log("Database connected");               // new

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));