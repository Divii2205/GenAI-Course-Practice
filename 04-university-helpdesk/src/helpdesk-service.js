import { getFinalText, collectToolActivity, logToolActivity } from "./agent-utils.js";

/** Raised when the agent finished without a usable final answer. */
export class EmptyAnswerError extends Error {
  constructor() {
    super("The agent did not produce a final answer.");
    this.name = "EmptyAnswerError";
  }
}

/** Runs the agent for one question and returns only the final answer text. */
export function createHelpdeskService(agent, { recursionLimit = 10 } = {}) {
  return async function answerQuestion(prompt) {
    const result = await agent.invoke({ messages: [{ role: "user", content: prompt }] }, { recursionLimit });

    // Intermediate messages are inspected in the terminal only.
    logToolActivity("helpdesk", collectToolActivity(result.messages));

    const text = getFinalText(result.messages);
    if (!text) throw new EmptyAnswerError();
    return text;
  };
}
