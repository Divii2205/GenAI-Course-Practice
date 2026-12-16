import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Settings are read from (first value wins):
// 1) server/.env  2) the project folder's .env  3) the Week folder's .env  4) the repo's shared .env
const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const dir of [serverDir, path.join(serverDir, ".."), path.join(serverDir, "..", ".."), path.join(serverDir, "..", "..", "..")]) {
  dotenv.config({ path: path.join(dir, ".env"), quiet: true });
}

/** Empty values and the "your-..." placeholders from .env.example count as missing. */
export function readValue(value) {
  const trimmed = value?.trim();
  return trimmed && !/^your-/i.test(trimmed) ? trimmed : undefined;
}

/** Ordered list of Gemini models: GEMINI_MODEL first, then GEMINI_FALLBACK_MODELS. */
export function geminiModels(env = process.env) {
  const main = readValue(env.GEMINI_MODEL);
  const backups = (readValue(env.GEMINI_FALLBACK_MODELS) ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  return [...new Set([main, ...backups].filter(Boolean))];
}
