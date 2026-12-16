import React, { useEffect, useRef, useState } from "react";
import { api } from "./services/api.js";
import {
  initialState, addChat, selectChat, addUserMessage, addReply, markFailed, deleteChat, activeChat,
  addSavedChats, setSavedMessages,
} from "./services/chatState.js";

/** Multi-conversation chat. Each chat has its own UUID; the server keeps one history per UUID. */
export default function Chat() {
  // Lazy initializer: the first id is created once, not on every render or request.
  const [state, setState] = useState(() => initialState(crypto.randomUUID()));
  const [prompt, setPrompt] = useState("");
  const [pendingId, setPendingId] = useState(""); // chat currently waiting for a reply

  const [loadError, setLoadError] = useState("");

  const chat = activeChat(state);
  const busy = !!pendingId;
  const listRef = useRef(null);

  // Keep the newest message in view.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [chat?.id, chat?.messages.length, chat?.error, pendingId]);

  // Bonus: after a refresh, the chat list comes back from MongoDB.
  useEffect(() => {
    api("/conversations")
      .then((saved) => setState((s) => addSavedChats(s, saved)))
      .catch((e) => setLoadError(`Could not load saved chats: ${e.message}`));
  }, []);

  // Opening a saved chat loads its messages once.
  useEffect(() => {
    if (!chat?.saved || chat.loaded) return;
    const id = chat.id;
    api(`/conversations/${encodeURIComponent(id)}/messages`)
      .then((data) => setState((s) => setSavedMessages(s, id, data.messages)))
      .catch((e) => setLoadError(`Could not load this chat: ${e.message}`));
  }, [chat?.id, chat?.saved, chat?.loaded]);

  function newChat() {
    if (busy) return;
    setState((s) => addChat(s, crypto.randomUUID()));
    setPrompt("");
  }

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;

    // Capture the originating chat BEFORE waiting, so the reply can never land in another chat.
    const originId = state.activeId;
    const userKey = crypto.randomUUID();
    setState((s) => addUserMessage(s, originId, userKey, text));
    setPrompt("");
    setPendingId(originId);
    try {
      const data = await api("/tutor/chat", "POST", { conversationId: originId, prompt: text });
      setState((s) => addReply(s, originId, userKey, crypto.randomUUID(), data.response));
    } catch (err) {
      setState((s) => markFailed(s, originId, userKey, err.message));
    } finally {
      setPendingId("");
    }
  }

  async function removeChat(id) {
    if (busy) return;
    if (!confirm("Delete this chat? It is removed from this page and from the database.")) return;
    setState((s) => deleteChat(s, id, crypto.randomUUID()));
    // Also clear the server's memory for this id. If this fails, the local chat is still gone.
    api(`/tutor/conversations/${encodeURIComponent(id)}`, "DELETE").catch(() => {});
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          Code <span>Tutor</span>
        </div>
        <button className="new" onClick={newChat} disabled={busy}>
          + New Chat
        </button>
        <nav aria-label="Chats">
          {state.order.map((id) => {
            const c = state.chats[id];
            return (
              <div key={id} className={`chat-item ${id === state.activeId ? "active" : ""}`}>
                <button onClick={() => setState((s) => selectChat(s, id))} disabled={busy && id !== state.activeId} title={id}>
                  {c.title}
                  {pendingId === id && <span className="dot"> ●</span>}
                </button>
                <button className="icon" onClick={() => removeChat(id)} disabled={busy} aria-label={`Delete ${c.title}`}>
                  ×
                </button>
              </div>
            );
          })}
        </nav>
        <footer>Chats are saved in MongoDB and come back after a refresh. IDs are not logins: anyone using this local app can open them.</footer>
      </aside>

      <main>
        {loadError && <p role="alert" className="error">{loadError}</p>}
        <h1>{chat.title}</h1>
        <p className="meta">
          Conversation ID: <code>{chat.id}</code>
        </p>
        <section className="panel chat">
          <div className="messages" ref={listRef}>
            {chat.messages.length ? (
              chat.messages.map((m) => (
                <div key={m.key} className={`bubble ${m.role} ${m.status}`}>
                  <strong>{m.role === "user" ? "You" : "Tutor"}</strong>
                  {m.status === "failed" && <span className="failed-tag"> · not sent</span>}
                  <p>{m.text}</p>
                </div>
              ))
            ) : (
              <p>Ask a coding question to start this chat.</p>
            )}
            {pendingId === chat.id && <p role="status" className="meta">Tutor is typing…</p>}
          </div>
          {chat.error && (
            <p role="alert" className="error">
              {chat.error}
            </p>
          )}
          <form onSubmit={send}>
            <label>
              Your question
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Explain closures with a small example" />
            </label>
            <button disabled={busy || !prompt.trim()}>{busy ? "Waiting for the tutor…" : "Send"}</button>
          </form>
        </section>
      </main>
    </div>
  );
}
