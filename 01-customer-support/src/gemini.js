import { GoogleGenAI } from "@google/genai";
import { SYSTEM_INSTRUCTION, buildUserPrompt } from "./prompt.js";

/**
 * Creates ONE reusable Gemini client and returns a function that drafts a reply.
 * The client is created once at startup, not per request.
 */
export function createReplyGenerator({ apiKey, model }) {
  const ai = new GoogleGenAI({ apiKey });

  return async function generateReply({ customerName, complaint, tone }) {
    const response = await ai.models.generateContent({
      model,
      contents: buildUserPrompt({ customerName, complaint, tone }),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.4,
      },
    });

    // Only the generated text is used — never the whole SDK response object.
    return typeof response.text === "string" ? response.text.trim() : "";
  };
}
