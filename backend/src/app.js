import express from "express";

const app = express();

// Allow Express to receive JSON data
app.use(express.json());

// Test route
app.get("/", (req, res) => {
    res.send("Backend is running!");
});

export default app;1