import { Server } from "socket.io";
import cookieParser from "cookie-parser";
import { requireAuth } from "../../shared/middleware/requireAuth.js";
import { sendMessage } from "./chat.service.js";

export function initializeChatSocket(server) {

    const origin = process.env.CLIENT_URL || "http://localhost:5173";

    const io = new Server(server, {
        cors: {
            origin,
            credentials: true
        },
        allowRequest: (req, callback) => {
            callback(null, !req.headers.origin || req.headers.origin === origin);
        }
    });

    // Parse cookies
    io.engine.use(cookieParser());

    // Authenticate the socket connection
    io.use(async (socket, next) => {
        try {
            await requireAuth(socket.request, null, () => {});

            socket.data.userId = String(socket.request.user._id);

            next();

        } catch (error) {
            next(new Error("Authentication failed"));
        }
    });

    // Listen for connections
    io.on("connection", (socket) => {

        const userId = socket.data.userId;

        socket.join(userId);

        console.log("User connected:", userId);

        // Typing is a temporary event, not a saved message.
        let typingReceiver = null;

        function stopTyping() {
            if (!typingReceiver) return;
            io.to(typingReceiver).emit("user_typing", { senderId: userId, isTyping: false });
            typingReceiver = null;
        }

        socket.on("typing", (data) => {
            const { receiverId, isTyping } = data ?? {};
            if (typeof receiverId !== "string" || !/^[a-f0-9]{24}$/.test(receiverId) || receiverId === userId || typeof isTyping !== "boolean") return;

            if (!isTyping) {
                if (typingReceiver === receiverId) stopTyping();
                return;
            }

            if (typingReceiver !== receiverId) stopTyping();
            typingReceiver = receiverId;
            io.to(receiverId).emit("user_typing", { senderId: userId, isTyping: true });
        });

        // Listen for incoming messages
        socket.on("send_message", async (data, callback) => {
            try {
                await requireAuth(socket.request, null, () => {});

                const message = await sendMessage(
                    userId,
                    data?.receiverId,
                    data?.text
                );

                stopTyping();

                io.to(userId)
                  .to(String(message.receiver))
                  .emit("receive_message", message);

                if (typeof callback === "function") {
                    callback({ success: true });
                }

            } catch (error) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        error: error.status ? error.message : "Unable to send message"
                    });
                }
            }
        });

        // Listen for disconnections
        socket.on("disconnect", () => {
            stopTyping();
            console.log("User disconnected:", userId);
        });
    });
    return io;
}
