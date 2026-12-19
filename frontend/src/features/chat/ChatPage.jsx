import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../auth/AuthContext";
import { getUser } from "../users/usersApi";
import { getConversations, getMessages } from "./chatApi";
import "./chat.css";

// Merge saved and live messages without displaying the same message twice.
function mergeMessages(saved, live) {
  const messages = new Map();
  for (const message of [...saved, ...live]) {
    messages.set(message._id, message);
  }
  return [...messages.values()].sort((a, b) =>
    new Date(a.createdAt) - new Date(b.createdAt) || a._id.localeCompare(b._id)
  );
}

// Load the selected conversation and handle its message input.
function Conversation({ userId, myId, liveMessages, connected, revision, sendMessage, sendTyping, isTyping }) {
  const [history, setHistory] = useState(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const messageListRef = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingSent = useRef(0);
  const messages = mergeMessages(history?.messages ?? [], liveMessages);
  const lastMessageId = messages.at(-1)?._id;

  useEffect(() => {
    let active = true;
    Promise.all([getUser(userId), getMessages(userId)])
      .then(([profile, data]) => {
        if (active) setHistory({ user: profile.user, messages: data.messages });
      })
      .catch(error => {
        if (active) setHistory({ error: error.message });
      });
    return () => { active = false; };
  }, [userId, revision]);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [lastMessageId]);

  const stopTyping = useCallback(() => {
    clearTimeout(typingTimer.current);
    if (lastTypingSent.current) sendTyping(userId, false);
    lastTypingSent.current = 0;
  }, [sendTyping, userId]);

  useEffect(() => () => stopTyping(), [stopTyping]);

  function handleDraftChange(event) {
    const value = event.target.value;
    setDraft(value);
    if (!connected || !value.trim()) {
      stopTyping();
      return;
    }
    const now = Date.now();
    if (now - lastTypingSent.current > 1000) {
      sendTyping(userId, true);
      lastTypingSent.current = now;
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1200);
  }

  async function handleSend(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending || !connected) return;

    setSending(true);
    setSendError("");
    stopTyping();
    try {
      await sendMessage(userId, text);
      // The socket's receive_message event adds the saved message to the list.
      setDraft("");
    } catch (error) {
      setSendError(error.message);
    } finally {
      setSending(false);
    }
  }

  if (!history) return <p role="status">Loading conversation...</p>;
  if (history.error) return <p role="alert">{history.error}</p>;

  return (
    <section className="chat-conversation" aria-label="Conversation">
      <header className="chat-conversation-header">
        <Link to={`/user/${history.user.username}`}>u/{history.user.username}</Link>
      </header>

      <div ref={messageListRef} className="chat-messages" role="log" aria-label="Messages">
        {messages.length === 0 && <p>No messages yet. Say hello!</p>}
        {messages.map(message => {
          const mine = message.sender === myId;
          return (
            <article key={message._id} className={`chat-message${mine ? " chat-message--mine" : ""}`}>
              <strong>{mine ? "You" : `u/${history.user.username}`}</strong>
              <p>{message.text}</p>
              <time dateTime={message.createdAt}>
                {new Date(message.createdAt).toLocaleString()}
              </time>
            </article>
          );
        })}
      </div>

      <div className="chat-typing" role="status" aria-live="polite">
        {isTyping && <span>u/{history.user.username} is typing<span className="chat-typing-dots" aria-hidden="true">...</span></span>}
      </div>
      {sendError && <p role="alert">{sendError}</p>}
      <form className="chat-form" onSubmit={handleSend}>
        <input
          aria-label="Message"
          placeholder="Type a message..."
          value={draft}
          maxLength={2000}
          disabled={sending}
          onChange={handleDraftChange}
          onBlur={stopTyping}
        />
        <button type="submit" disabled={!connected || sending || !draft.trim()}>
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
    </section>
  );
}

// One connection for the whole chat page, not one connection per conversation.
function ChatSession({ myId }) {
  const { userId } = useParams();
  const socketRef = useRef(null);
  const [conversations, setConversations] = useState([]);
  const [listError, setListError] = useState("");
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [revision, setRevision] = useState(0);
  const [liveMessages, setLiveMessages] = useState({});
  const [typingUsers, setTypingUsers] = useState({});

  useEffect(() => {
    let active = true;
    let requestId = 0;
    const typingTimers = new Map();
    const socket = io({ autoConnect: false, withCredentials: true });
    socketRef.current = socket;

    async function refreshConversations() {
      const id = ++requestId;
      try {
        const data = await getConversations();
        if (active && id === requestId) {
          setConversations(data.conversations);
          setListError("");
        }
      } catch (error) {
        if (active && id === requestId) setListError(error.message);
      }
    }

    socket.on("connect", () => {
      setConnected(true);
      setConnectionError("");
      // Refresh history on reconnect to recover messages sent while offline.
      setRevision(previous => previous + 1);
      refreshConversations();
    });

    function clearTyping() {
      typingTimers.forEach(clearTimeout);
      typingTimers.clear();
      setTypingUsers({});
    }

    socket.on("disconnect", () => {
      setConnected(false);
      clearTyping();
    });
    socket.on("connect_error", error => {
      setConnected(false);
      setConnectionError(error.message);
    });

    socket.on("receive_message", message => {
      const otherId = message.sender === myId ? message.receiver : message.sender;
      setLiveMessages(previous => ({
        ...previous,
        [otherId]: mergeMessages(previous[otherId] ?? [], [message])
      }));
      refreshConversations();
    });

    socket.on("user_typing", ({ senderId, isTyping }) => {
      clearTimeout(typingTimers.get(senderId));
      typingTimers.delete(senderId);
      setTypingUsers(previous => ({ ...previous, [senderId]: isTyping }));
      if (isTyping) {
        // Fallback if a stop event is missed during a connection loss.
        typingTimers.set(senderId, setTimeout(() => {
          typingTimers.delete(senderId);
          setTypingUsers(previous => ({ ...previous, [senderId]: false }));
        }, 3500));
      }
    });

    refreshConversations();
    socket.connect();

    return () => {
      active = false;
      typingTimers.forEach(clearTimeout);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [myId]);

  const sendTyping = useCallback((receiverId, isTyping) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("typing", { receiverId, isTyping });
    }
  }, []);

  async function sendMessage(receiverId, text) {
    const socket = socketRef.current;
    if (!socket?.connected) throw new Error("Chat is disconnected.");
    const result = await socket.timeout(5000).emitWithAck("send_message", { receiverId, text });
    if (!result.success) throw new Error(result.error || "Unable to send message.");
  }

  return (
    <section className="chat-page">
      <h1>Chats</h1>
      {!connected && <p role="status">{connectionError || "Connecting to chat..."}</p>}
      <div className="chat-layout">
        <aside className="chat-sidebar" aria-label="Conversations">
          {listError && <p role="alert">{listError}</p>}
          {!listError && conversations.length === 0 && <p>No conversations yet. Start a chat from a user's profile.</p>}
          {conversations.map(person => {
            const id = person.id ?? person._id;
            return (
              <Link key={id} to={`/chat/${id}`} aria-current={userId === id ? "page" : undefined}>
                u/{person.username}
              </Link>
            );
          })}
        </aside>

        {userId && userId !== myId ? (
          <Conversation
            key={userId}
            userId={userId}
            myId={myId}
            liveMessages={liveMessages[userId] ?? []}
            connected={connected}
            revision={revision}
            sendMessage={sendMessage}
            sendTyping={sendTyping}
            isTyping={Boolean(typingUsers[userId])}
          />
        ) : <p className="chat-empty">Select a conversation.</p>}
      </div>
    </section>
  );
}

export default function ChatPage() {
  const { user, loading, openLogin } = useAuth();
  if (loading) return <p role="status">Checking session...</p>;
  if (!user) return <section className="chat-page"><h1>Chats</h1><button className="chat-login-button" type="button" onClick={openLogin}>Log in to chat</button></section>;
  return <ChatSession key={user.id} myId={user.id} />;
}
