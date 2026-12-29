
import { io } from "socket.io-client";

// Replace with the access token from Ghouse's login cookie
const GHOUSE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFmZjE2ZDYwMDg0ODBkY2QxNDQ5MWUiLCJpYXQiOjE3OTc5MjM5NDgsImV4cCI6MTc5NzkyNDg0OH0.IXKXyo_mAbm0-xZ0BZdBzEqnljAZgxrkdL2hsAuQJLA";

// Replace with the access token from Rahul's login cookie
const RAHUL_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjIwMDBlZTBhMGViNDA0OGM1MGMxZmQiLCJpYXQiOjE3OTc5MjQwMzcsImV4cCI6MTc5NzkyNDkzN30.LBvemp8GssTnkOaNCDrbec1R3twDr9F7zDG1gwDhN6k";

const CHANNEL_ID = "6b2a0f602e5addeec5e38ded";


// Connect Ghouse
const ghouseSocket = io("http://localhost:5000", {
    extraHeaders: {
        Cookie: `accessToken=${GHOUSE_TOKEN}`
    }
});


// Connect Rahul
const rahulSocket = io("http://localhost:5000", {
    extraHeaders: {
        Cookie: `accessToken=${RAHUL_TOKEN}`
    }
});


// GHOUSE CONNECTION
ghouseSocket.on("connect", () => {

    console.log("Ghouse connected:", ghouseSocket.id);

    ghouseSocket.emit("join_channel", {
        channelId: CHANNEL_ID
    });
});


// RAHUL CONNECTION
rahulSocket.on("connect", () => {

    console.log("Rahul connected:", rahulSocket.id);

    rahulSocket.emit("join_channel", {
        channelId: CHANNEL_ID
    });
});


// GHOUSE JOINED CHANNEL
ghouseSocket.on("channel_joined", (data) => {

    console.log("Ghouse joined channel:", data);

    // Send message after joining
    ghouseSocket.emit("send_channel_message", {
        channelId: CHANNEL_ID,
        content: "Hello Rahul! This is a real-time message."
    });
});


// RAHUL JOINED CHANNEL
rahulSocket.on("channel_joined", (data) => {

    console.log("Rahul joined channel:", data);
});


// RECEIVE NEW CHANNEL MESSAGE
ghouseSocket.on("new_channel_message", (message) => {

    console.log("Ghouse received:", message);
});

rahulSocket.on("new_channel_message", (message) => {

    console.log("Rahul received:", message);
});


// ERRORS
ghouseSocket.on("socket_error", (error) => {
    console.log("Ghouse error:", error);
});

rahulSocket.on("socket_error", (error) => {
    console.log("Rahul error:", error);
});

ghouseSocket.on("connect_error", (error) => {
    console.log("Ghouse connection error:", error.message);
});

rahulSocket.on("connect_error", (error) => {
    console.log("Rahul connection error:", error.message);
});
