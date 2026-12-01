import { getFinalText, collectToolActivity, logToolActivity } from "./agent-utils.js";

/** Raised when the agent finished without a usable final answer. */
export class EmptyAnswerError extends Error {
  constructor() {
    super("The agent did not produce a final answer.");
    this.name = "EmptyAnswerError";
  }
}

/**
 * Runs the agent for one question. The authorization flag comes from the HTTP request
 * and is passed to tools through the run config, out of the model's reach.
 */
export function createExpenseService(agent, { recursionLimit = 12 } = {}) {
  return async function answerExpenseQuestion({ prompt, authorizeExpenseChanges = false }) {
    const result = await agent.invoke(
      { messages: [{ role: "user", content: prompt }] },
      { recursionLimit, configurable: { authorizeExpenseChanges } }
    );

    logToolActivity("expenses", collectToolActivity(result.messages));

    const text = getFinalText(result.messages);
    if (!text) throw new EmptyAnswerError();
    return text;
  };
}
