
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import http from "http";
import * as dotenv from "dotenv";

import connectDB from "./config/db.js";
import initSocket from "./config/socket.js";
import { getCorsOptions } from "./config/corsConfig.js";

import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import serverRoutes from "./routes/serverRoutes.js";
import channelRoutes from "./routes/channelRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import roleRoutes from "./routes/roleRoutes.js";
import inviteRoutes from "./routes/inviteRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import systemAdminRoutes from "./routes/systemAdminRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import { blockDuringMaintenance } from "./middleware/maintenanceMiddleware.js";

dotenv.config();

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(cors(getCorsOptions()));
app.use("/api", blockDuringMaintenance);

// REST API routes
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/system-admin", systemAdminRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/servers", serverRoutes);
app.use("/api", channelRoutes);
app.use("/api", messageRoutes);
app.use("/api", roleRoutes);
app.use("/api", inviteRoutes);
app.use("/api/notifications", notificationRoutes);

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "ServerHub Authentication Server Running"
    });
});

// Create HTTP server
const httpServer = http.createServer(app);

const startServer = async () => {
    try {
        await connectDB();

        // Initialize Socket.IO
        const io = initSocket(httpServer);

        // Make Socket.IO available in controllers
        app.set("io", io);

        const PORT = process.env.PORT || 5000;

        httpServer.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log("Socket.IO server initialized");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
