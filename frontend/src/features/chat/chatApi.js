import { api } from "../../shared/api/client";

export const getConversations = () =>
  api.get("/chat/conversations");

export const getMessages = (userId) =>
  api.get(`/chat/messages/${userId}`);
