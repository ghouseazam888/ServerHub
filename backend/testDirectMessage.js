import { io } from "socket.io-client";

const GHOUSE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFmZjE2ZDYwMDg0ODBkY2QxNDQ5MWUiLCJpYXQiOjE3OTc5MzA2NDgsImV4cCI6MTc5NzkzMTU0OH0.7pUolPozfea6ckPKKd3Iab7XifwOd-7tYozAuR8oEO0";
const RAHUL_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjIwMDBlZTBhMGViNDA0OGM1MGMxZmQiLCJpYXQiOjE3OTc5MzA3NDYsImV4cCI6MTc5NzkzMTY0Nn0.dXELTUC1nRxApEfkA0o3nc1PKCovo8WCXfuP60ew944";

const CONVERSATION_ID = "6b2a13bbf3412f6d5c779daf";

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

let ghouseJoined = false;
let rahulJoined = false;
let messageSent = false;

// Send message after both users join
function sendMessageWhenReady() {

    if (ghouseJoined && rahulJoined && !messageSent) {

        messageSent = true;

        console.log("\nBoth users joined conversation!");

        ghouseSocket.emit("send_direct_message", {
            conversationId: CONVERSATION_ID,
            content: "Hello Rahul! This is my private message."
        });
    }
}

// Ghouse connected
ghouseSocket.on("connect", () => {

    console.log("Ghouse connected:", ghouseSocket.id);

    ghouseSocket.emit("join_conversation", {
        conversationId: CONVERSATION_ID
    });
});

// Rahul connected
rahulSocket.on("connect", () => {

    console.log("Rahul connected:", rahulSocket.id);

    rahulSocket.emit("join_conversation", {
        conversationId: CONVERSATION_ID
    });
});

// Ghouse joined
ghouseSocket.on("conversation_joined", (data) => {

    console.log("Ghouse joined conversation:", data);

    ghouseJoined = true;

    sendMessageWhenReady();
});

// Rahul joined
rahulSocket.on("conversation_joined", (data) => {

    console.log("Rahul joined conversation:", data);

    rahulJoined = true;

    sendMessageWhenReady();
});

// Receive message
ghouseSocket.on("new_direct_message", (message) => {

    console.log("\nGhouse received:", message);
});

rahulSocket.on("new_direct_message", (message) => {

    console.log("\nRahul received:", message);
});

// Sender confirmation
ghouseSocket.on("direct_message_sent", (data) => {

    console.log("\nMessage sent successfully:", data);
});

// Errors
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