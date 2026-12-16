import { DatabaseError } from "../services/history/mongo.js";
import { ProviderError } from "../services/tutor.service.js";

/** Conversation ids: 1–100 letters, digits, hyphens or underscores. An id is NOT a login. */
export const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
export const MAX_PROMPT = 4000;
export const validId = (id) => typeof id === "string" && ID_PATTERN.test(id);

function fail(res, error, where) {
  if (error instanceof ProviderError) {
    console.error(`[tutor] ${where}: AI provider failed: ${error.message}`);
    return res.status(502).json({ error: "The AI tutor is unavailable right now. Please try again." });
  }
  console.error(`[tutor] ${where}: ${error.message}`);
  if (error instanceof DatabaseError) return res.status(500).json({ error: "Database error. Your message was not saved. Please try again." });
  return res.status(500).json({ error: "Server error." });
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
      return fail(res, error, `chat ${conversationId}`);
    }
  }

  async function deleteConversation(req, res) {
    if (!validId(req.params.id)) return res.status(400).json({ error: "Invalid conversation id." });
    try {
      await history.clear(req.params.id);
      return res.status(204).end();
    } catch (error) {
      return fail(res, error, `delete ${req.params.id}`);
    }
  }

  /** GET /api/conversations — no model call. */
  async function listConversations(req, res) {
    try {
      return res.json(await history.list());
    } catch (error) {
      return fail(res, error, "list conversations");
    }
  }

  /** GET /api/conversations/:id/messages — no model call. */
  async function getMessages(req, res) {
    const { id } = req.params;
    if (!validId(id)) return res.status(400).json({ error: "Invalid conversation id." });
    try {
      if (!(await history.exists(id))) return res.status(404).json({ error: "Conversation not found." });
      return res.json({ conversationId: id, messages: await history.get(id) });
    } catch (error) {
      return fail(res, error, `messages ${id}`);
    }
  }

  return { postChat, deleteConversation, listConversations, getMessages };
}
