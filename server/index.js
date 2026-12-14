import authRoutes from "./routes/authRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import express from "express";

import mongoose from "mongoose";
import categoryRoutes from "./routes/categoryRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({ ok: true });
});

app.use("/api/categories", categoryRoutes);
app.use("/api/auth", authRoutes);
app.use(notFound);
app.use(errorHandler);

await mongoose.connect(process.env.MONGO_URI);
console.log("Database connected");

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
