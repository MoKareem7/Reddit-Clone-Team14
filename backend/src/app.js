import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./modules/auth/auth.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import { notFound, errorHandler } from "./shared/middleware/errorHandler.js";

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);

app.get("/api/health", (req, res) => {
    res.json({
        message: "Reddit backend is working!"
    });
});

app.use(notFound);
app.use(errorHandler);

export default app;
