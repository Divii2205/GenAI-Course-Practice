// Step 2 of the guide: confirm Gemini connectivity with a harmless prompt.
import { GoogleGenAI } from "@google/genai";
import { loadConfig } from "../src/config.js";

try {
  const { apiKey, model } = loadConfig();
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: "Reply with one short sentence confirming you are reachable.",
  });
  console.log(`Connected to ${model}. Model said: ${response.text?.trim()}`);
} catch (error) {
  console.error("Connection check failed:", error?.message ?? error);
  process.exit(1);
}
