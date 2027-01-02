import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import User from "../models/User.js";
import { hashTrackingId, normalizeTrackingId } from "./trackingId.js";

let ioInstance = null;

export const initSocket = (httpServer, allowedOrigins = []) => {
    ioInstance = new Server(httpServer, {
        cors: {
            origin: allowedOrigins.length > 0 ? allowedOrigins : true,
            credentials: true,
        },
    });

    ioInstance.use(async (socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) return next();
        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(payload.id).select("_id role isActive name");
            if (user?.isActive) {
                socket.data.user = {
                    id: user._id.toString(),
                    role: user.role,
                    name: user.name,
                };
            }
        } catch {
            // Allow unauthenticated sockets for public/track updates; ignore invalid token
        }
        return next();
    });

    ioInstance.on("connection", (socket) => {
        socket.join("public");

        const user = socket.data.user;
        if (user) {
            socket.join(`user:${user.id}`);
            if (user.role === "admin") socket.join("admins");
            if (user.role === "authority") socket.join("authorities");
        }

        socket.on("join:track", (rawTrackingId) => {
            const normalized = normalizeTrackingId(rawTrackingId);
            if (!/^SW-[A-Z0-9]{6}$/.test(normalized)) return;
            const hash = hashTrackingId(normalized);
            socket.join(`track:${hash}`);
        });

        socket.on("leave:track", (rawTrackingId) => {
            const normalized = normalizeTrackingId(rawTrackingId);
            if (!normalized) return;
            const hash = hashTrackingId(normalized);
            socket.leave(`track:${hash}`);
        });
    });

    return ioInstance;
};

export const getIO = () => ioInstance;
