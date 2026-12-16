import { llm } from "../services/llm.service.js";
import { STUDY_ASSISTANT_SYSTEM_PROMPT } from "../prompts/ChatSystemPrompt.js";
import { getHistory, addMessage } from "../services/memory.service.js";

// Plan generation moved to controllers/planPreview.js (preview + confirm).

export async function chat(req, res) {
  const { prompt, conversationId } = req.body ?? {};

  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "A non-empty prompt is required" });
  }

  try {
    const history = getHistory(conversationId);
    const messages = [
      { role: "system", content: STUDY_ASSISTANT_SYSTEM_PROMPT },
      ...history,
      { role: "user", content: prompt },
    ];

    const result = await llm.invoke(messages);
    const answer = result.text?.trim() ?? "";
    if (!answer) return res.status(502).json({ error: "AI service returned an empty answer" });

    addMessage(conversationId, "user", prompt);
    // Fixed: the class code saved the reply with role "system"; it is the assistant's message.
    addMessage(conversationId, "assistant", answer);

    return res.json({ response: answer });
  } catch (error) {
    console.error("LangChain call failed:", error.message);
    return res.status(502).json({ error: "AI service failed" });
  }
}
