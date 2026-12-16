/** Conversation ids: 1–100 letters, digits, hyphens or underscores. An id is NOT a login. */
export const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
export const MAX_PROMPT = 4000;

export function validId(id) {
  return typeof id === "string" && ID_PATTERN.test(id);
}

export function createTutorHandlers({ chat, history }) {
  async function postChat(req, res) {
    const { conversationId, prompt } = req.body ?? {};
    if (!validId(conversationId)) {
      return res.status(400).json({ error: "conversationId must be 1–100 letters, digits, hyphens or underscores." });
    }
    if (typeof prompt !== "string" || !prompt.trim()) return res.status(400).json({ error: "prompt must be non-empty text." });
    if (prompt.length > MAX_PROMPT) return res.status(400).json({ error: `prompt must be at most ${MAX_PROMPT} characters.` });

    try {
      const response = await chat(conversationId, prompt.trim());
      return res.status(200).json({ conversationId, response });
    } catch (error) {
      console.error(`[tutor] model call failed for ${conversationId}: ${error.message} (history unchanged: ${history.size(conversationId)} message(s))`);
      return res.status(502).json({ error: "The AI tutor is unavailable right now. Please try again." });
    }
  }

  function deleteConversation(req, res) {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid conversation id." });
    const existed = history.clear(id);
    console.log(`[tutor] cleared conversation ${id} (${existed ? "had history" : "was already empty"})`);
    return res.status(204).end();
  }

  return { postChat, deleteConversation };
}
