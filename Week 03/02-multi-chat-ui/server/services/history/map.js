/**
 * Stage 3 — a Map keyed by conversation id (the final version).
 * Each id has its own list of { role, content } messages, oldest first.
 * The data lives in server RAM: it is lost when the server restarts and it grows with every turn.
 */
export function createMapHistory() {
  const conversations = new Map();

  return {
    mode: "map",
    /** A copy of this conversation's messages. Unknown ids simply have no history yet. */
    get: (conversationId) => (conversations.get(conversationId) ?? []).map((m) => ({ ...m })),
    /** Stores a successful turn: the user's question and the assistant's answer, in order. */
    saveTurn: (conversationId, userText, assistantText) => {
      if (!conversations.has(conversationId)) conversations.set(conversationId, []);
      conversations.get(conversationId).push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    /** Removes ONE conversation. Returns true if it existed. Other conversations are untouched. */
    clear: (conversationId) => conversations.delete(conversationId),
    size: (conversationId) => conversations.get(conversationId)?.length ?? 0,
    ids: () => [...conversations.keys()],
  };
}
