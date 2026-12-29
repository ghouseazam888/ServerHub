
import { io } from "socket.io-client";

const SERVER_URL = "http://localhost:5000";

const SERVER_ID = "6b2a0efd2e5addeec5e38deb";

const GHOUSE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFmZjE2ZDYwMDg0ODBkY2QxNDQ5MWUiLCJpYXQiOjE3OTc5MzMxOTEsImV4cCI6MTc5NzkzNDA5MX0.mKI81F1E_cXrqS9FIgTrMrtX-QmXTmSu8DU5iih8XBw";
const RAHUL_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjIwMDBlZTBhMGViNDA0OGM1MGMxZmQiLCJpYXQiOjE3OTc5MzMyMzYsImV4cCI6MTc5NzkzNDEzNn0.ClO1EGj4wPyUwZqpfi4nthgRVYaGbsUsiZzF1K2exoc";

console.log("Test script started...");

const ghouseSocket = io(SERVER_URL, {
    extraHeaders: {
        Cookie: `accessToken=${GHOUSE_TOKEN}`
    }
});

const rahulSocket = io(SERVER_URL, {
    extraHeaders: {
        Cookie: `accessToken=${RAHUL_TOKEN}`
    }
});

// Ghouse connection
ghouseSocket.on("connect", () => {
    console.log("Ghouse connected");

    ghouseSocket.emit("join_server", {
        serverId: SERVER_ID
    });
});

ghouseSocket.on("server_joined", (data) => {
    console.log("Ghouse joined server:", data);
});

ghouseSocket.on("member_joined", (data) => {
    console.log("Ghouse received member_joined:", data);
});

// Rahul connection
rahulSocket.on("connect", () => {
    console.log("Rahul connected");

    rahulSocket.emit("join_server", {
        serverId: SERVER_ID
    });
});

rahulSocket.on("server_joined", (data) => {
    console.log("Rahul joined server:", data);
});

rahulSocket.on("member_joined", (data) => {
    console.log("Rahul received member_joined:", data);
});

// Errors
ghouseSocket.on("socket_error", (error) => console.log("Ghouse error:", error));
rahulSocket.on("socket_error", (error) => console.log("Rahul error:", error));

setTimeout(() => {
    console.log("Test is still running...");
}, 5000);
