// Sends every acceptance-test prompt to the running server and prints the results.
// Usage: start the server (npm start), then in another terminal run: npm run requests
// The SERVER terminal shows which tools ran and whether web search was used for each request.
import dotenv from "dotenv";

dotenv.config({ quiet: true });
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 3006}`;

const prompts = [
  "Price of MacBook Air?",
  "Laptops under or equal to INR 60,000?",
  "Is Dell Inspiron available?",
  "Recommend an available 16GB laptop within INR 60,000",
  "Compare ASUS Vivobook with online prices",
  "I need a laptop and accessories within INR 60,000. What can I buy?",
  "What is an operating system?",
  "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?",
  "", // expect 400
];

for (const prompt of prompts) {
  try {
    const res = await fetch(`${BASE_URL}/shopping/chat`, {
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
