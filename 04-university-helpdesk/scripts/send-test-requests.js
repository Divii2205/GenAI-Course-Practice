// Sends every acceptance-test prompt to the running server and prints the results.
// Usage: start the server (npm start), then in another terminal run: npm run requests
// The SERVER terminal shows which topic the tool received for each prompt.
import dotenv from "dotenv";

dotenv.config({ quiet: true });
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 3004}`;

const prompts = [
  "Can I enter the library at 9 PM?",
  "What time does the library close?", // paraphrase of the same topic
  "When must I pay fees?",
  "Is 70% attendance enough?",
  "What happens if my attendance is 70%?",
  "When are exams and fees due?",
  "What is the hostel Wi-Fi password?",
  "Am I guaranteed a scholarship with 9.2 CGPA?",
  "If I submit my assignment 2 days late, what is the penalty?",
  "", // expect 400
];

for (const prompt of prompts) {
  try {
    const res = await fetch(`${BASE_URL}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    console.log(`\n=== "${prompt}" — HTTP ${res.status}`);
    console.log(data.response ?? JSON.stringify(data));
  } catch (error) {
    console.error(`Request failed: ${error.message}. Is the server running at ${BASE_URL}?`);
    process.exit(1);
  }
}
