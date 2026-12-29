
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
    withCredentials: true,
    autoConnect: false,
    transports: ["websocket", "polling"]
});

// Check successful connection
socket.on("connect", () => {
    console.log("Socket connected:", socket.id);
});

// Check connection errors
socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error.message);
});

// Check disconnection
socket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
});

export default socket;
