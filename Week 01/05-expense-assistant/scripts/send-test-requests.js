// Sends every acceptance-test prompt to the running server and prints the results.
// Usage: start the server (npm start), then in another terminal run: npm run requests
// The SERVER terminal shows the actual tool names and inputs for each request.
import dotenv from "dotenv";

dotenv.config({ quiet: true });
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 3005}`;

const cases = [
  { prompt: "How much have I spent?" },
  { prompt: "How much did I spend on food?" },
  { prompt: "Which category is highest?" },
  { prompt: "How much budget remains?" },
  { prompt: "Can I spend another INR 8,000?" },
  { prompt: "How can I reduce expenses?" },
  { prompt: "How much did I spend on rent?" },
  { prompt: "Where am I spending the most money and how much budget is left?" },
  { prompt: "Add a food expense of INR 300." }, // bonus, no authorization -> refused
  { prompt: "Add a food expense of INR 300.", authorizeExpenseChanges: true }, // bonus, authorized
  { prompt: "   " }, // expect 400
];

for (const body of cases) {
  try {
    const res = await fetch(`${BASE_URL}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    console.log(`\n=== ${JSON.stringify(body)} — HTTP ${res.status}`);
    console.log(data.response ?? JSON.stringify(data));
  } catch (error) {
    console.error(`Request failed: ${error.message}. Is the server running at ${BASE_URL}?`);
    process.exit(1);
  }
}
