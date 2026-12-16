import Conversation from "../../models/Conversation.js";
import Message from "../../models/Message.js";

/** A database problem (reported as HTTP 500), kept apart from AI provider problems (502). */
export class DatabaseError extends Error {
  constructor(what, cause) {
    super(`Database error while ${what}: ${cause?.message ?? cause}`);
    this.name = "DatabaseError";
  }
}

async function guard(what, work) {
  try {
    return await work();
  } catch (error) {
    throw new DatabaseError(what, error);
  }
}

/**
 * MongoDB-backed history. Same shape as the old Map store, but every call is async.
 * Saving is two steps (upsert metadata, then insert both messages): it is NOT atomic.
 */
export function createMongoHistory() {
  return {
    mode: "mongodb",

    /** This conversation's messages only, oldest first, as { role, content } for the model. */
    get: (conversationId) =>
      guard("reading history", async () => {
        const docs = await Message.find({ conversationId })
          .sort({ createdAt: 1, _id: 1 })
          .select({ role: 1, content: 1, _id: 0 })
          .lean();
        return docs.map(({ role, content }) => ({ role, content }));
      }),

    /** Called only after a successful answer. Awaited before the API reports success. */
    saveTurn: (conversationId, userText, assistantText) =>
      guard("saving the turn", async () => {
        // 1) Create the conversation on its first successful turn; keep the original title after that.
        const now = Date.now();
        await Conversation.updateOne(
          { _id: conversationId },
          { $setOnInsert: { title: userText.slice(0, 100), createdAt: new Date(now) }, $set: { updatedAt: new Date(now) } },
          { upsert: true, timestamps: false }
        );
        // 2) Store both messages. The user message gets the earlier timestamp.
        await Message.insertMany([
          { conversationId, role: "user", content: userText, createdAt: new Date(now), updatedAt: new Date(now) },
          { conversationId, role: "assistant", content: assistantText, createdAt: new Date(now + 1), updatedAt: new Date(now + 1) },
        ]);
      }),

    /** Deletes one conversation and its messages. Returns true if it existed. */
    clear: (conversationId) =>
      guard("clearing the conversation", async () => {
        const [messages, conversation] = await Promise.all([
          Message.deleteMany({ conversationId }),
          Conversation.deleteOne({ _id: conversationId }),
        ]);
        return messages.deletedCount > 0 || conversation.deletedCount > 0;
      }),

    size: (conversationId) => guard("counting messages", () => Message.countDocuments({ conversationId })),

    /** For GET /api/conversations: most recently updated first. */
    list: () =>
      guard("listing conversations", async () => {
        const docs = await Conversation.find().sort({ updatedAt: -1, _id: 1 }).select({ title: 1, updatedAt: 1 }).lean();
        return docs.map((c) => ({ id: c._id, title: c.title, updatedAt: c.updatedAt }));
      }),

    exists: (conversationId) => guard("reading the conversation", async () => !!(await Conversation.exists({ _id: conversationId }))),
  };
}
