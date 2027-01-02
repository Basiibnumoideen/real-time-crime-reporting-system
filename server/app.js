import cors from "cors";
import express from "express";
import helmet from "helmet";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import { UPLOADS_DIR } from "./utils/uploadMedia.js";

export const getAllowedOrigins = () => {
    const raw = process.env.CLIENT_URL || "http://localhost:5173";
    return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
};

export const createApp = () => {
    const app = express();
    const allowedOrigins = getAllowedOrigins();

    app.set("trust proxy", 1);

    app.use(
        helmet({
            crossOriginResourcePolicy: { policy: "cross-origin" },
        })
    );
    app.use(
        cors({
            origin: (origin, callback) => {
                if (!origin || allowedOrigins.includes(origin)) {
                    return callback(null, true);
                }
                return callback(Object.assign(new Error("CORS origin not allowed"), { status: 403 }));
            },
            credentials: true,
        })
    );
    app.use(express.json({ limit: "1mb" }));
    app.use("/uploads", express.static(UPLOADS_DIR));

    app.get("/api/health", (req, res) => {
        res.json({ ok: true, timestamp: new Date().toISOString() });
    });

    app.use("/api/auth", authRoutes);
    app.use("/api/categories", categoryRoutes);
    app.use("/api/reports", reportRoutes);
    app.use("/api/admin", adminRoutes);
    app.use("/api/notifications", notificationRoutes);

    app.use(notFound);
    app.use(errorHandler);

    return app;
};
