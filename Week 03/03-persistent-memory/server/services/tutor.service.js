import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutor.prompt.js";

/** A failure from the AI provider (reported as HTTP 502). */
export class ProviderError extends Error {
  constructor(message) {
    super(message);
    this.name = "ProviderError";
  }
}

/**
 * Builds the model input in chronological order:
 * system prompt -> this conversation's earlier user/assistant messages -> the current question (once).
 * Saved data alone gives the model no memory: it only "remembers" what we put in this list.
 */
export function buildMessages(history, prompt) {
  return [{ role: "system", content: TUTOR_SYSTEM_PROMPT }, ...history, { role: "user", content: prompt }];
}

export function describeInput(messages) {
  return messages
    .map((m, i) => `  ${String(i + 1).padStart(2)}. ${m.role.padEnd(9)} ${m.role === "system" ? "(tutor system prompt)" : JSON.stringify(m.content.length > 70 ? m.content.slice(0, 69) + "…" : m.content)}`)
    .join("\n");
}

/**
 * The tutor: reads history from MongoDB, calls the model, then saves the turn.
 * - database read/write problems throw DatabaseError (500)
 * - model problems throw ProviderError (502) and nothing is written
 */
export function createTutor({ llm, history, trace = true }) {
  return async function chat(conversationId, prompt) {
    const messages = buildMessages(await history.get(conversationId), prompt);
    if (trace) console.log(`[trace] conversation=${conversationId} model input (${messages.length - 2} earlier message(s) from MongoDB):\n${describeInput(messages)}`);

    let answer;
    try {
      const result = await llm.invoke(messages);
      answer = (typeof result?.text === "string" ? result.text : typeof result?.content === "string" ? result.content : "").trim();
    } catch (error) {
      throw new ProviderError(error.message);
    }
    if (!answer) throw new ProviderError("The model returned an empty answer.");

    await history.saveTurn(conversationId, prompt, answer); // awaited: success is only reported after the write
    if (trace) console.log(`[trace] saved turn; conversation ${conversationId} now has ${await history.size(conversationId)} message document(s)`);
    return answer;
  };
}
