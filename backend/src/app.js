import express from "express";
import chatRoutes from "./modules/chat/chat.routes.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./modules/auth/auth.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import communitiesRoutes from "./modules/communities/communities.routes.js";
import searchRoutes from "./modules/search/search.routes.js";
import { errorHandler, notFound } from "./shared/middleware/errorHandler.js";

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.get("/", (req, res) => res.send("Backend is running!"));

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/communities", communitiesRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/chat", chatRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
