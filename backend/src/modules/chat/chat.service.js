import mongoose from "mongoose";
import Message from "./message.model.js";
import User from "../users/user.model.js";
import { AppError } from "../../shared/utils/AppError.js";


// Save a new message
export async function sendMessage(senderId, receiverId, text) {

    if (!mongoose.isObjectIdOrHexString(receiverId)) {
        throw new AppError(400, "Invalid receiver ID");
    }

    if (String(senderId) === String(receiverId)) {
        throw new AppError(400, "You cannot message yourself");
    }

    if (typeof text !== "string" || !text.trim() || text.length > 2000) {
        throw new AppError(400, "Invalid message");
    }

    const receiver = await User.findById(receiverId);

    if (!receiver) {
        throw new AppError(404, "User not found");
    }

    const message = await Message.create({
        sender: senderId,
        receiver: receiverId,
        text: text.trim()
    });

    return message;
}


// Retrieve messages between two users
export async function getMessages(userId, otherUserId) {

    if (!mongoose.isObjectIdOrHexString(otherUserId)) {
        throw new AppError(400, "Invalid user ID");
    }

    const messages = await Message.find({
        $or: [
            { sender: userId, receiver: otherUserId },
            { sender: otherUserId, receiver: userId }
        ]
    }).sort({ createdAt: 1 });

    return messages;
}


// Retrieve users involved in my conversations
export async function getConversations(userId) {

    const receivers = await Message.distinct("receiver", {
        sender: userId
    });

    const senders = await Message.distinct("sender", {
        receiver: userId
    });

    const users = await User.find({
        _id: { $in: [...receivers, ...senders] }
    }).select("username displayName avatarUrl");

    return users;
}