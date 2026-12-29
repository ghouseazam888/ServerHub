
import { io } from "socket.io-client";

// Use fresh access tokens locally.
const GHOUSE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFmZjE2ZDYwMDg0ODBkY2QxNDQ5MWUiLCJpYXQiOjE3OTc5MzE0MzksImV4cCI6MTc5NzkzMjMzOX0.mHEwAsq6byz-neBuGAjZB5kp5jyu9Az58gOFFMoRQXA";
const RAHUL_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjIwMDBlZTBhMGViNDA0OGM1MGMxZmQiLCJpYXQiOjE3OTc5MzE1MDgsImV4cCI6MTc5NzkzMjQwOH0.9FY-DDn3oEuy0FK_vtmjtBlBZLOI0OaIgrMlmRIRyNw";

const CHANNEL_ID = "6b2a0f602e5addeec5e38ded";

const ghouseSocket = io("http://localhost:5000", {
    extraHeaders: {
        Cookie: `accessToken=${GHOUSE_TOKEN}`
    }
});

const rahulSocket = io("http://localhost:5000", {
    extraHeaders: {
        Cookie: `accessToken=${RAHUL_TOKEN}`
    }
});

// Ghouse connection
ghouseSocket.on("connect", () => {
    console.log("Ghouse connected");

    ghouseSocket.emit("join_channel", {
        channelId: CHANNEL_ID
    });
});

ghouseSocket.on("channel_joined", (data) => {
    console.log("Ghouse joined channel:", data.message);
});

// Rahul connection
rahulSocket.on("connect", () => {
    console.log("Rahul connected");

    rahulSocket.emit("join_channel", {
        channelId: CHANNEL_ID
    });
});

rahulSocket.on("channel_joined", (data) => {
    console.log("Rahul joined channel:", data.message);
});

// Rahul receives typing notification
rahulSocket.on("user_typing", (data) => {
    console.log("Rahul received user_typing:", data);
});

// Ghouse receives typing notification
ghouseSocket.on("user_typing", (data) => {
    console.log("Ghouse received user_typing:", data);
});

// Error handling
ghouseSocket.on("socket_error", (error) => {
    console.log("Ghouse error:", error);
});

rahulSocket.on("socket_error", (error) => {
    console.log("Rahul error:", error);
});

// Wait until both users join before testing
let ghouseJoined = false;
let rahulJoined = false;
let typingStarted = false;

const startTypingTest = () => {

    if (ghouseJoined && rahulJoined && !typingStarted) {

        typingStarted = true;

        console.log("\nGhouse is typing...");

        ghouseSocket.emit("typing", {
            channelId: CHANNEL_ID,
            isTyping: true
        });

        setTimeout(() => {

            console.log("\nGhouse stopped typing...");

            ghouseSocket.emit("typing", {
                channelId: CHANNEL_ID,
                isTyping: false
            });

        }, 3000);
    }
};

ghouseSocket.on("channel_joined", () => {
    ghouseJoined = true;
    startTypingTest();
});

rahulSocket.on("channel_joined", () => {
    rahulJoined = true;
    startTypingTest();
});
