import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutor.prompt.js";

/**
 * Builds the model input in chronological order:
 * system prompt -> this conversation's earlier user/assistant messages -> the current question (once).
 */
export function buildMessages(history, prompt) {
  return [{ role: "system", content: TUTOR_SYSTEM_PROMPT }, ...history, { role: "user", content: prompt }];
}

/** Short, readable trace of what the model receives (synthetic test data only, never keys). */
export function describeInput(messages) {
  return messages
    .map((m, i) => `  ${String(i + 1).padStart(2)}. ${m.role.padEnd(9)} ${m.role === "system" ? "(tutor system prompt)" : JSON.stringify(m.content.length > 70 ? m.content.slice(0, 69) + "…" : m.content)}`)
    .join("\n");
}

/**
 * The tutor: reads history, calls the model, and saves the turn ONLY after a non-empty answer.
 * If the model fails, history is left exactly as it was.
 */
export function createTutor({ llm, history, trace = true }) {
  return async function chat(conversationId, prompt) {
    const messages = buildMessages(history.get(conversationId), prompt);
    if (trace) console.log(`[trace] mode=${history.mode} conversation=${conversationId} model input:\n${describeInput(messages)}`);

    const result = await llm.invoke(messages);
    const answer = (typeof result?.text === "string" ? result.text : typeof result?.content === "string" ? result.content : "").trim();
    if (!answer) throw new Error("The model returned an empty answer.");

    history.saveTurn(conversationId, prompt, answer);
    if (trace) {
      console.log(
        history.mode === "stateless"
          ? "[trace] stateless: nothing is saved"
          : `[trace] saved this turn; conversation ${conversationId} now has ${history.size(conversationId)} message(s)`
      );
    }
    return answer;
  };
}
