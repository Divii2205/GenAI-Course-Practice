/**
 * Chat state for the browser, as plain functions that never change their input.
 *
 * state = {
 *   activeId: "uuid",                    // the chat on screen
 *   order:    ["uuid", ...],             // newest chat first
 *   chats:    { uuid: { id, title, messages: [{ key, role, text, status }], error } }
 * }
 * Everything lives in page memory only: a refresh clears it.
 */

export const NEW_TITLE = "New chat";

export function createChat(id) {
  return { id, title: NEW_TITLE, messages: [], error: "" };
}

export function initialState(id) {
  return { activeId: id, order: [id], chats: { [id]: createChat(id) } };
}

/** New Chat: a fresh id with an empty transcript, shown straight away. */
export function addChat(state, id) {
  return { activeId: id, order: [id, ...state.order], chats: { ...state.chats, [id]: createChat(id) } };
}

export function selectChat(state, id) {
  return state.chats[id] ? { ...state, activeId: id } : state;
}

/** A title from the first question (no AI needed). */
export function titleFrom(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 40 ? clean.slice(0, 39) + "…" : clean;
}

function updateChat(state, chatId, change) {
  const chat = state.chats[chatId];
  if (!chat) return state; // the chat was deleted while waiting: drop the update
  return { ...state, chats: { ...state.chats, [chatId]: change(chat) } };
}

/** Adds the user's question (status "pending") to the chat that sent it. */
export function addUserMessage(state, chatId, key, text) {
  return updateChat(state, chatId, (chat) => ({
    ...chat,
    title: chat.messages.length === 0 ? titleFrom(text) : chat.title,
    error: "",
    messages: [...chat.messages, { key, role: "user", text, status: "pending" }],
  }));
}

/** The reply goes to the ORIGINATING chat (captured before the request), not the visible one. */
export function addReply(state, chatId, userKey, replyKey, text) {
  return updateChat(state, chatId, (chat) => ({
    ...chat,
    messages: [
      ...chat.messages.map((m) => (m.key === userKey ? { ...m, status: "sent" } : m)),
      { key: replyKey, role: "assistant", text, status: "sent" },
    ],
  }));
}

/** A failed request: mark the question as failed and show an error. No assistant message is added. */
export function markFailed(state, chatId, userKey, error) {
  return updateChat(state, chatId, (chat) => ({
    ...chat,
    error,
    messages: chat.messages.map((m) => (m.key === userKey ? { ...m, status: "failed" } : m)),
  }));
}

/** Bonus: delete a chat from the page. If it was on screen, show the next one (or the given new id). */
export function deleteChat(state, id, fallbackId) {
  if (!state.chats[id]) return state;
  const { [id]: _removed, ...chats } = state.chats;
  const order = state.order.filter((c) => c !== id);
  if (order.length === 0) return initialState(fallbackId);
  return { chats, order, activeId: state.activeId === id ? order[0] : state.activeId };
}

export const activeChat = (state) => state.chats[state.activeId];

/**
 * Bonus: adds chats saved in MongoDB (from GET /api/conversations) to the list, after the
 * chats already on the page. Their messages are loaded later, when the chat is opened.
 */
export function addSavedChats(state, saved) {
  const chats = { ...state.chats };
  const order = [...state.order];
  for (const c of saved) {
    if (chats[c.id]) continue;
    chats[c.id] = { id: c.id, title: c.title, messages: [], error: "", saved: true, loaded: false };
    order.push(c.id);
  }
  return { ...state, chats, order };
}

/** Bonus: fills a saved chat with its messages from GET /api/conversations/:id/messages. */
export function setSavedMessages(state, chatId, messages) {
  return updateChat(state, chatId, (chat) => ({
    ...chat,
    loaded: true,
    messages: messages.map((m, i) => ({ key: `${chatId}-${i}`, role: m.role, text: m.content, status: "sent" })),
  }));
}
