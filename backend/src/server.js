import dotenv from "dotenv";
import { connectDB } from "./shared/config/db.js";
import { createServer } from "node:http";
import { initializeChatSocket } from "./modules/chat/chat.socket.js";

dotenv.config({ path: [".env.local", ".env"] });
const port = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required");
    const { default: app } = await import("./app.js");
    await connectDB();
    const server = createServer(app);
    initializeChatSocket(server);
    server.listen(port, "0.0.0.0", () => {
        console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  }
}

startServer();
