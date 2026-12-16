/**
 * Stage 2 — ONE global array (teaching step only; do not use in real apps).
 * Every message from every user and every conversation goes into the same list,
 * so chat B "remembers" what was said in chat A. This file exists to show that risk.
 */
export function createArrayHistory() {
  const messages = []; // shared by everyone

  return {
    mode: "array",
    // The conversation id is ignored: that is exactly the problem.
    get: () => messages.map((m) => ({ ...m })),
    saveTurn: (_conversationId, userText, assistantText) => {
      messages.push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    clear: () => {
      const had = messages.length > 0;
      messages.length = 0; // clearing one chat clears everyone's history
      return had;
    },
    size: () => messages.length,
  };
}
