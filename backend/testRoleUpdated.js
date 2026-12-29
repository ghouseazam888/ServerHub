
import { io } from "socket.io-client";

const SERVER_URL = "http://localhost:5000";
const SERVER_ID = "6b2a0efd2e5addeec5e38deb";

const GHOUSE_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjFmZjE2ZDYwMDg0ODBkY2QxNDQ5MWUiLCJpYXQiOjE3OTc5MzQyODUsImV4cCI6MTc5NzkzNTE4NX0.BP0mVJI_1YBs81SDsRqlTr2bgO6vlBI98oNMzqeEO28";
const RAHUL_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjIwMDBlZTBhMGViNDA0OGM1MGMxZmQiLCJpYXQiOjE3OTc5MzQzMjQsImV4cCI6MTc5NzkzNTIyNH0.IuZjvYur_2ap2Sng1OoYBzKtpX4eMNVwwGVy7lQuexk";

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

ghouseSocket.on("connect", () => {
    console.log("Ghouse connected");

    ghouseSocket.emit("join_server", { serverId: SERVER_ID });
});

rahulSocket.on("connect", () => {
    console.log("Rahul connected");

    rahulSocket.emit("join_server", { serverId: SERVER_ID });
});

ghouseSocket.on("server_joined", (data) => {
    console.log("Ghouse joined server:", data);
});

rahulSocket.on("server_joined", (data) => {
    console.log("Rahul joined server:", data);
});

// Listen for role_updated
ghouseSocket.on("role_updated", (data) => {
    console.log("Ghouse received role_updated:", data);
});

rahulSocket.on("role_updated", (data) => {
    console.log("Rahul received role_updated:", data);
});

ghouseSocket.on("socket_error", (error) => {
    console.log("Ghouse error:", error);
});

rahulSocket.on("socket_error", (error) => {
    console.log("Rahul error:", error);
});

console.log("Role update test started...");
