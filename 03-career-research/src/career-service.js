import { buildUserMessage } from "./agent.js";
import {
  getFinalText,
  collectToolActivity,
  summarizeSearches,
  logToolActivity,
  removeUnverifiedUrls,
} from "./agent-utils.js";

/** Raised when no search succeeded, so market claims would be unsupported. */
export class ResearchUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = "ResearchUnavailableError";
  }
}

/** Raised when the agent finished without a usable final answer. */
export class EmptyAnswerError extends Error {
  constructor() {
    super("The agent did not produce a final answer.");
    this.name = "EmptyAnswerError";
  }
}

/**
 * Runs the agent for one student profile and returns only the final, verified text.
 */
export function createCareerService(agent, { recursionLimit = 12 } = {}) {
  return async function analyzeCareer(profile) {
    const result = await agent.invoke(
      { messages: [{ role: "user", content: buildUserMessage(profile) }] },
      { recursionLimit }
    );

    // Development trace: user -> model tool request -> tool result -> final answer.
    const activity = collectToolActivity(result.messages);
    logToolActivity("career", activity);

    const { successful, retrievedUrls } = summarizeSearches(activity);
    if (successful === 0) {
      // No retrieved evidence: refuse rather than return unsupported market claims.
      throw new ResearchUnavailableError(
        activity.length === 0 ? "The agent did not run any web search." : "All web searches failed."
      );
    }

    const text = getFinalText(result.messages);
    if (!text) throw new EmptyAnswerError();

    const { text: verified, removed } = removeUnverifiedUrls(text, retrievedUrls);
    if (removed.length > 0) {
      console.warn(`[career] Removed ${removed.length} URL(s) not present in search results:`, removed);
    }
    return verified;
  };
}
