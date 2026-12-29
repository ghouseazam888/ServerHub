
import { io } from "socket.io-client";
import { API_ORIGIN } from "../config/apiConfig";

const socket = io(API_ORIGIN, {
    withCredentials: true,
    auth: {},
    autoConnect: false,
    transports: ["websocket", "polling"]
});

export const connectSocket = () => {
    if (!socket.connected && !socket.active) {
        socket.connect();
    }
};

let currentAccessToken = "";
let refreshSocketAccessToken = null;

export const setSocketAccessToken = (accessToken) => {
    const nextToken = accessToken || "";
    if (nextToken === currentAccessToken) return;

    currentAccessToken = nextToken;
    socket.auth = nextToken ? { accessToken: nextToken } : {};

    if (!nextToken) {
        socket.disconnect();
        return;
    }

    if (socket.active) {
        socket.disconnect();
        socket.connect();
    }
};

export const setSocketAccessTokenRefreshHandler = (handler) => {
    refreshSocketAccessToken = handler;
};

socket.on("connect_error", (error) => {
    if (
        error.message === "Invalid or expired access token" &&
        refreshSocketAccessToken
    ) {
        void refreshSocketAccessToken();
    }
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
