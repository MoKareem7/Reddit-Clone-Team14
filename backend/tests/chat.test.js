import request from "supertest";
import { createServer } from "node:http";
import { io as Client } from "socket.io-client";

import app from "../src/app.js";
import { initializeChatSocket } from "../src/modules/chat/chat.socket.js";

import {
    startTestDB,
    clearTestDB,
    stopTestDB,
    validUser
} from "./helpers.js";

let server;
let io;
let url;
let sockets = [];


// Start the temporary database and Socket.IO server
beforeAll(async () => {

    await startTestDB();

    server = createServer(app);

    io = initializeChatSocket(server);

    await new Promise(resolve => server.listen(0, resolve));

    url = `http://localhost:${server.address().port}`;
});


// Clean up after each test
afterEach(async () => {

    sockets.forEach(socket => socket.disconnect());

    sockets = [];

    await clearTestDB();
});


// Shut everything down
afterAll(async () => {

    await new Promise(resolve => io.close(resolve));

    await stopTestDB();
});


// Create a test user
async function registerUser(username) {

    const response = await request(app)
        .post("/api/auth/register")
        .send(validUser({
            username,
            email: `${username}@example.com`
        }));

    expect(response.status).toBe(201);

    return response.body;
}


// Connect a test client
function connectClient(token) {

    return new Promise((resolve, reject) => {

        const socket = Client(url, {
            reconnection: false,
            timeout: 5000,
            extraHeaders: token
                ? { Cookie: `token=${token}` }
                : {}
        });

        sockets.push(socket);

        socket.once("connect", () => resolve(socket));

        socket.once("connect_error", reject);
    });
}


// Authentication tests
describe("Chat authentication", () => {

    test("rejects unauthenticated socket connections", async () => {

        await expect(connectClient())
            .rejects.toThrow("Authentication failed");
    });

    test("accepts authenticated socket connections", async () => {

        const { token } = await registerUser("ahmed");

        const socket = await connectClient(token);

        expect(socket.connected).toBe(true);
    });

    test("rejects unauthenticated chat history requests", async () => {

        const response = await request(app)
            .get("/api/chat/conversations");

        expect(response.status).toBe(401);
    });
});


describe("Private messaging", () => {

    test("saves and delivers a message only to the sender and receiver", async () => {

        const ahmed = await registerUser("ahmed");
        const mohamed = await registerUser("mohamed");
        const omar = await registerUser("omar");

        const ahmedSocket = await connectClient(ahmed.token);
        const mohamedSocket = await connectClient(mohamed.token);
        const omarSocket = await connectClient(omar.token);

        const ahmedMessages = [];
        const mohamedMessages = [];
        const omarMessages = [];

        ahmedSocket.on("receive_message", message => {
            ahmedMessages.push(message);
        });

        mohamedSocket.on("receive_message", message => {
            mohamedMessages.push(message);
        });

        omarSocket.on("receive_message", message => {
            omarMessages.push(message);
        });

        const result = await ahmedSocket.timeout(5000).emitWithAck(
            "send_message",
            {
                receiverId: mohamed.user.id,
                text: "Hello Mohamed!"
            }
        );

        expect(result.success).toBe(true);

        // Give the clients time to receive their events
        await new Promise(resolve => setTimeout(resolve, 200));

        expect(ahmedMessages).toHaveLength(1);
        expect(mohamedMessages).toHaveLength(1);
        expect(omarMessages).toHaveLength(0);

        expect(mohamedMessages[0].text).toBe("Hello Mohamed!");

        expect(mohamedMessages[0].sender).toBe(ahmed.user.id);

        expect(mohamedMessages[0].receiver).toBe(mohamed.user.id);
    });
});


describe("Chat history", () => {

    test("retrieves saved messages and unique conversations", async () => {

        const ahmed = await registerUser("ahmed");
        const mohamed = await registerUser("mohamed");
        const omar = await registerUser("omar");

        const ahmedSocket = await connectClient(ahmed.token);
        const mohamedSocket = await connectClient(mohamed.token);

        // Ahmed sends a message
        await ahmedSocket.timeout(5000).emitWithAck(
            "send_message",
            {
                receiverId: mohamed.user.id,
                text: "Hello Mohamed!"
            }
        );

        // Mohamed replies
        await mohamedSocket.timeout(5000).emitWithAck(
            "send_message",
            {
                receiverId: ahmed.user.id,
                text: "Hello Ahmed!"
            }
        );

        // Retrieve their message history
        const history = await request(app)
            .get(`/api/chat/messages/${mohamed.user.id}`)
            .set("Authorization", `Bearer ${ahmed.token}`);

        expect(history.status).toBe(200);

        expect(history.body.messages).toHaveLength(2);

        expect(history.body.messages[0].text).toBe("Hello Mohamed!");

        expect(history.body.messages[1].text).toBe("Hello Ahmed!");

        // Retrieve Ahmed's conversation list
        const conversations = await request(app)
            .get("/api/chat/conversations")
            .set("Authorization", `Bearer ${ahmed.token}`);

        expect(conversations.status).toBe(200);

        expect(conversations.body.conversations).toHaveLength(1);

        expect(conversations.body.conversations[0].username)
            .toBe("mohamed");

        // Omar cannot retrieve their private conversation
        const privateHistory = await request(app)
            .get(`/api/chat/messages/${ahmed.user.id}`)
            .set("Authorization", `Bearer ${omar.token}`);

        expect(privateHistory.status).toBe(200);
        expect(privateHistory.body.messages).toHaveLength(0);
    });
});


describe("Message validation", () => {

    test("rejects an empty message", async () => {

        const ahmed = await registerUser("ahmed");
        const mohamed = await registerUser("mohamed");

        const socket = await connectClient(ahmed.token);

        const result = await socket.timeout(5000).emitWithAck(
            "send_message",
            {
                receiverId: mohamed.user.id,
                text: ""
            }
        );

        expect(result.success).toBe(false);

        expect(result.error).toBe("Invalid message");
    });
});


test("saves messages when the receiver is offline", async () => {

    const ahmed = await registerUser("ahmed");
    const mohamed = await registerUser("mohamed");

    // Only Ahmed connects
    const ahmedSocket = await connectClient(ahmed.token);

    const result = await ahmedSocket.timeout(5000).emitWithAck(
        "send_message",
        {
            receiverId: mohamed.user.id,
            text: "Are you there?"
        }
    );

    expect(result.success).toBe(true);

    // Mohamed opens his conversation later
    const history = await request(app)
        .get(`/api/chat/messages/${ahmed.user.id}`)
        .set("Authorization", `Bearer ${mohamed.token}`);

    expect(history.status).toBe(200);
    expect(history.body.messages).toHaveLength(1);
    expect(history.body.messages[0].text).toBe("Are you there?");
});


test("rejects messages to a nonexistent user", async () => {

    const ahmed = await registerUser("ahmed");

    const socket = await connectClient(ahmed.token);

    const result = await socket.timeout(5000).emitWithAck(
        "send_message",
        {
            receiverId: "507f1f77bcf86cd799439011",
            text: "Hello!"
        }
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("User not found");
});

test("sends typing and stopped typing only to the intended recipient without saving a message", async () => {
    const ahmed = await registerUser("ahmed");
    const mohamed = await registerUser("mohamed");
    const omar = await registerUser("omar");
    const ahmedSocket = await connectClient(ahmed.token);
    const mohamedSocket = await connectClient(mohamed.token);
    const omarSocket = await connectClient(omar.token);
    const unrelatedEvents = [];
    omarSocket.on("user_typing", event => unrelatedEvents.push(event));

    function waitForTyping() {
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error("Typing event not received")), 5000);
            mohamedSocket.once("user_typing", event => {
                clearTimeout(timer);
                resolve(event);
            });
        });
    }

    const started = waitForTyping();
    ahmedSocket.emit("typing", { receiverId: mohamed.user.id, isTyping: true });
    expect(await started).toEqual({ senderId: ahmed.user.id, isTyping: true });

    const stopped = waitForTyping();
    ahmedSocket.emit("typing", { receiverId: mohamed.user.id, isTyping: false });
    expect(await stopped).toEqual({ senderId: ahmed.user.id, isTyping: false });

    const history = await request(app)
        .get(`/api/chat/messages/${ahmed.user.id}`)
        .set("Authorization", `Bearer ${mohamed.token}`);
    expect(history.status).toBe(200);
    expect(history.body.messages).toHaveLength(0);
    expect(unrelatedEvents).toHaveLength(0);
});
