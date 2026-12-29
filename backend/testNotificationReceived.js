
import { io } from "socket.io-client";
import readline from "readline";

const SERVER_URL = "http://localhost:5000";

const conversationId = "6b2a13bbf3412f6d5c779daf";

// Paste your fresh access tokens locally
const Ghouse_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFmZjE2ZDYwMDg0ODBkY2QxNDQ5MWUiLCJpYXQiOjE3OTgwODU3NzAsImV4cCI6MTc5ODA4NjY3MH0.w7NNW8ygFa1lOHye3DzJQZ5IpawqltnPKDgvRrNrraM";
const Rahul_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjIwMDBlZTBhMGViNDA0OGM1MGMxZmQiLCJpYXQiOjE3OTgwODU4ODYsImV4cCI6MTc5ODA4Njc4Nn0.9jCnzyc-j8BHEpyA6_-mo_L2BuL2CbsO64L-sfBDJbE";

// Connect Ghouse
const ghouse = io(SERVER_URL, {
    extraHeaders: {
        Cookie: `accessToken=${Ghouse_TOKEN}`
    }
});

// Connect Rahul
const rahul = io(SERVER_URL, {
    extraHeaders: {
        Cookie: `accessToken=${Rahul_TOKEN}`
    }
});

let readyCount = 0;
let messageSent = false;

function checkReady() {

    readyCount++;

    if (readyCount === 2 && !messageSent) {

        messageSent = true;

        console.log("\nBoth users joined conversation!");

        console.log("Ghouse is sending a message to Rahul...\n");

        ghouse.emit("send_direct_message", {
            conversationId,
            content: "Hello Rahul! Testing notification_received event."
        });
    }
}

// Ghouse connection
ghouse.on("connect", () => {
    console.log("Ghouse connected");

    ghouse.emit("join_conversation", {
        conversationId
    });
});

ghouse.on("conversation_joined", (data) => {
    console.log("Ghouse joined conversation:", data);
    checkReady();
});

// Rahul connection
rahul.on("connect", () => {
    console.log("Rahul connected");

    rahul.emit("join_conversation", {
        conversationId
    });
});

rahul.on("conversation_joined", (data) => {
    console.log("Rahul joined conversation:", data);
    checkReady();
});

// Rahul receives notification
rahul.on("notification_received", (notification) => {

    console.log("\nRahul received notification_received:");

    console.log(notification);
});

// Ghouse message sent
ghouse.on("direct_message_sent", (data) => {

    console.log("\nGhouse message sent successfully:");
    console.log(data);
});

// Socket errors
ghouse.on("socket_error", (error) => {
    console.log("Ghouse socket error:", error);
});

rahul.on("socket_error", (error) => {
    console.log("Rahul socket error:", error);
});

ghouse.on("connect_error", (error) => {
    console.log("Ghouse connection error:", error.message);
});

rahul.on("connect_error", (error) => {
    console.log("Rahul connection error:", error.message);
});

// Keep test running
console.log("Notification test started...");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

rl.question("\nPress ENTER to stop the test...", () => {
    ghouse.disconnect();
    rahul.disconnect();
    rl.close();
    process.exit(0);
});