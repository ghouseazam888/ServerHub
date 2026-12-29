
import { io } from "socket.io-client";

import readline from "node:readline";
const GHOUSE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFmZjE2ZDYwMDg0ODBkY2QxNDQ5MWUiLCJpYXQiOjE3OTc5MzE0MzksImV4cCI6MTc5NzkzMjMzOX0.mHEwAsq6byz-neBuGAjZB5kp5jyu9Az58gOFFMoRQXA";
const RAHUL_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjIwMDBlZTBhMGViNDA0OGM1MGMxZmQiLCJpYXQiOjE3OTc5MzE1MDgsImV4cCI6MTc5NzkzMjQwOH0.9FY-DDn3oEuy0FK_vtmjtBlBZLOI0OaIgrMlmRIRyNw";

const SERVER_ID = "6b2a0efd2e5addeec5e38deb";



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

// Ghouse events
ghouseSocket.on("connect", () => {
    console.log("Ghouse connected");

    ghouseSocket.emit("join_server", {
        serverId: SERVER_ID
    });
});

ghouseSocket.on("server_joined", (data) => {
    console.log("Ghouse joined server:", data.message);
});

ghouseSocket.on("user_online", (data) => {
    console.log("Ghouse received user_online:", data);
});

ghouseSocket.on("user_offline", (data) => {
    console.log("Ghouse received user_offline:", data);
});

// Rahul events
rahulSocket.on("connect", () => {
    console.log("Rahul connected");

    rahulSocket.emit("join_server", {
        serverId: SERVER_ID
    });
});

rahulSocket.on("server_joined", (data) => {
    console.log("Rahul joined server:", data.message);
});

rahulSocket.on("user_online", (data) => {
    console.log("Rahul received user_online:", data);
});

rahulSocket.on("user_offline", (data) => {
    console.log("Rahul received user_offline:", data);
});

// Error handling
ghouseSocket.on("socket_error", (error) => {
    console.log("Ghouse error:", error);
});

rahulSocket.on("socket_error", (error) => {
    console.log("Rahul error:", error);
});

// Manual disconnect controls
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log("\nAfter both users join:");
console.log("Type g + Enter to disconnect Ghouse");
console.log("Type r + Enter to disconnect Rahul");
console.log("Type q + Enter to quit\n");

rl.on("line", (input) => {
    const command = input.trim().toLowerCase();

    if (command === "g") {
        console.log("Disconnecting Ghouse...");
        ghouseSocket.disconnect();
    } else if (command === "r") {
        console.log("Disconnecting Rahul...");
        rahulSocket.disconnect();
    } else if (command === "q") {
        ghouseSocket.disconnect();
        rahulSocket.disconnect();
        rl.close();
        process.exit(0);
    }
});