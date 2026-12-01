import {
  getFinalText,
  collectToolActivity,
  summarizeSearches,
  logToolActivity,
  removeUnverifiedUrls,
} from "./agent-utils.js";

/** Raised when the agent finished without a usable final answer. */
export class EmptyAnswerError extends Error {
  constructor() {
    super("The agent did not produce a final answer.");
    this.name = "EmptyAnswerError";
  }
}

/** Runs the agent for one request and returns only the final, link-verified text. */
export function createShoppingService(agent, { recursionLimit = 16 } = {}) {
  return async function answerShoppingQuestion(prompt) {
    const result = await agent.invoke({ messages: [{ role: "user", content: prompt }] }, { recursionLimit });

    const activity = collectToolActivity(result.messages);
    logToolActivity("shopping", activity);
    const { searches, retrievedUrls } = summarizeSearches(activity);
    console.log(`[shopping] web search used: ${searches.length > 0 ? `yes (${searches.length} call(s))` : "no"}`);

    const text = getFinalText(result.messages);
    if (!text) throw new EmptyAnswerError();

    // Only links that tavily_search actually returned may reach the client.
    const { text: verified, removed } = removeUnverifiedUrls(text, retrievedUrls);
    if (removed.length > 0) {
      console.warn(`[shopping] Removed ${removed.length} URL(s) not present in search results:`, removed);
    }
    return verified;
  };
}
