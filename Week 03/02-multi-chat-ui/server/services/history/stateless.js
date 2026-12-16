/**
 * Stage 1 — stateless. Nothing is remembered: every model call gets only the
 * system prompt and the current question, so follow-up questions cannot work.
 */
export function createStatelessHistory() {
  return {
    mode: "stateless",
    get: () => [],
    saveTurn: () => {},
    clear: () => false,
    size: () => 0,
  };
}
