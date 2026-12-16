// Evidence for the three teaching stages: prints exactly what the model receives in each one.
// Usage: npm run trace            (real Gemini, about 9 model calls)
//        npm run trace -- --fake  (no AI: a stand-in model, to show the inputs only)
import "../config/env.js";
import { createHistory } from "../services/history/index.js";
import { createTutor } from "../services/tutor.service.js";
import { geminiLlm } from "../services/llm.service.js";

const fake = process.argv.includes("--fake");
const llm = fake ? { invoke: async (m) => ({ text: `(stand-in answer; the model saw ${m.length} messages)` }) } : geminiLlm;

const steps = [
  ["chat-a", "My preferred language is JavaScript. Just reply OK."],
  ["chat-a", "Which language do I prefer? Answer in one word."],
  ["chat-b", "Which language do I prefer? Answer in one word."],
];

for (const mode of ["stateless", "array", "map"]) {
  console.log(`\n=== Stage: ${mode}`);
  const chat = createTutor({ llm, history: createHistory(mode) });
  for (const [id, prompt] of steps) {
    try {
      const answer = await chat(id, prompt);
      console.log(`[answer] ${id}: ${answer.replace(/\s+/g, " ").slice(0, 160)}\n`);
    } catch (error) {
      console.log(`[answer] ${id}: model call failed (${error.message})\n`);
    }
  }
}
