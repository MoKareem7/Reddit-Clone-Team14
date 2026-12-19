import * as chatService from "./chat.service.js";


// Retrieve my saved messages with another user
export async function getMessages(req, res) {

    const messages = await chatService.getMessages(
        req.user._id,
        req.params.userId
    );

    res.status(200).json({ messages });
}


// Retrieve my conversations
export async function getConversations(req, res) {

    const conversations = await chatService.getConversations(
        req.user._id
    );

    res.status(200).json({ conversations });
}