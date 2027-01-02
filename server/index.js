import http from "node:http";
import mongoose from "mongoose";
import { createApp, getAllowedOrigins } from "./app.js";
import { initSocket } from "./utils/socket.js";

for (const key of ["MONGO_URI", "JWT_SECRET"]) {
    if (!process.env[key]) {
        console.error(`Missing ${key}. Set it in server/.env or in your host's environment settings.`);
        process.exit(1);
    }
}

const PORT = process.env.PORT || 5000;
const app = createApp();
const server = http.createServer(app);

initSocket(server, getAllowedOrigins());

await mongoose.connect(process.env.MONGO_URI);
console.log("Database connected");

server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
