// Sends every acceptance-test scenario to the running server and prints the results.
// Usage: start the server (npm start), then in another terminal run: npm run requests
// Watch the SERVER terminal to see the logged tavily_search calls for each request.
import dotenv from "dotenv";

dotenv.config({ quiet: true });
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${process.env.PORT || 3003}`;

const cases = [
  {
    name: "Frontend role, React skills",
    body: { targetRole: "Frontend Developer", currentSkills: ["HTML", "CSS", "JavaScript", "React"], experienceLevel: "Fresher", location: "India" },
  },
  {
    name: "Backend role, Node.js skills",
    body: { targetRole: "Backend Developer", currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"], experienceLevel: "Fresher", location: "India" },
  },
  {
    name: "AI Engineer, no AI skills (empty skills array)",
    body: { targetRole: "AI Engineer", currentSkills: [], experienceLevel: "Fresher", location: "India" },
  },
  {
    name: "Different target location",
    body: { targetRole: "Backend Developer", currentSkills: ["Java", "Spring Boot"], experienceLevel: "Junior (1 year)", location: "Berlin, Germany" },
  },
  {
    name: "Missing target role (expect 400)",
    body: { currentSkills: ["JavaScript"], experienceLevel: "Fresher", location: "India" },
  },
  {
    name: "currentSkills not an array (expect 400)",
    body: { targetRole: "Backend Developer", currentSkills: "JavaScript", experienceLevel: "Fresher", location: "India" },
  },
  {
    name: "Bonus: weeksAvailable = 8",
    body: { targetRole: "Full Stack Developer", currentSkills: ["JavaScript", "React"], experienceLevel: "Fresher", location: "Bengaluru, India", weeksAvailable: 8 },
  },
];

for (const { name, body } of cases) {
  try {
    console.log(`\n=== ${name}`);
    console.log("Request :", JSON.stringify(body));
    const res = await fetch(`${BASE_URL}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    console.log(`HTTP ${res.status}`);
    console.log(data.response ?? JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Request failed: ${error.message}. Is the server running at ${BASE_URL}?`);
    process.exit(1);
  }
}
