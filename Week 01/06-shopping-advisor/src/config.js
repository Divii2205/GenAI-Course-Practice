import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Settings are read from two places:
// 1) this project's own .env (optional), then
// 2) the shared .env in the repo's top folder (two levels up; one level up is also read).
// A value that is already set is never replaced, so the project's own file wins.
dotenv.config({ path: path.join(projectDir, ".env"), quiet: true });
dotenv.config({ path: path.join(projectDir, "..", ".env"), quiet: true });
dotenv.config({ path: path.join(projectDir, "..", "..", ".env"), quiet: true });

/** Treats empty values and the "your-..." placeholders from .env.example as missing. */
function readValue(value) {
  const trimmed = value?.trim();
  return trimmed && !/^your-/i.test(trimmed) ? trimmed : undefined;
}

/**
 * Reads configuration from environment variables.
 * Throws a clear error (without printing any secret) when something is missing.
 */
export function loadConfig(env = process.env) {
  const apiKey = readValue(env.GEMINI_API_KEY);
  const model = readValue(env.GEMINI_MODEL);
  const tavilyApiKey = readValue(env.TAVILY_API_KEY);

  const missing = [];
  if (!apiKey) missing.push("GEMINI_API_KEY");
  if (!model) missing.push("GEMINI_MODEL");
  if (!tavilyApiKey) missing.push("TAVILY_API_KEY");
  if (missing.length > 0) {
    throw new Error(
      `Missing required setting(s): ${missing.join(", ")}. ` +
        "Fill them in the shared .env in the main folder (or in a .env inside this project)."
    );
  }

  // Optional backup models, tried in order when a model is busy or out of quota.
  const fallbacks = (readValue(env.GEMINI_FALLBACK_MODELS) ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const models = [...new Set([model, ...fallbacks])];

  // Each project has its own default port. Do not put PORT in the shared .env.
  return { apiKey, model, models, tavilyApiKey, port: Number(env.PORT) || 3006 };
}
