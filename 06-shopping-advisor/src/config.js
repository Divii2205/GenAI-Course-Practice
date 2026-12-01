import dotenv from "dotenv";

dotenv.config({ quiet: true });

/**
 * Reads configuration from environment variables.
 * Throws a clear error (without printing any secret) when something is missing.
 */
export function loadConfig(env = process.env) {
  const apiKey = env.GEMINI_API_KEY?.trim();
  const model = env.GEMINI_MODEL?.trim();
  const tavilyApiKey = env.TAVILY_API_KEY?.trim();

  const missing = [];
  if (!apiKey) missing.push("GEMINI_API_KEY");
  if (!model) missing.push("GEMINI_MODEL");
  if (!tavilyApiKey) missing.push("TAVILY_API_KEY");
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(", ")}. ` +
        "Copy .env.example to .env and fill in the values."
    );
  }

  return { apiKey, model, tavilyApiKey, port: Number(env.PORT) || 3006 };
}
