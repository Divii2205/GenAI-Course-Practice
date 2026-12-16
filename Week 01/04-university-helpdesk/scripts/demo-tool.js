// Steps 2 and 4 of the guide: test the lookup function and the tool WITHOUT any LLM.
// Usage: npm run demo:tool
import { getUniversityInformation } from "../src/lookup.js";
import { universityInformationTool } from "../src/tools.js";

console.log("--- Plain JavaScript lookup ---");
console.log("'  Library '  ->", getUniversityInformation("  Library "));
console.log("'exams'       ->", getUniversityInformation("exams"));
console.log("'hostel wifi' ->", getUniversityInformation("hostel wifi"));

console.log("\n--- tool.invoke() with a valid topic ---");
console.log(await universityInformationTool.invoke({ topic: "fees" }));

console.log("\n--- tool.invoke() with an unknown topic ---");
console.log(await universityInformationTool.invoke({ topic: "hostel" }));

console.log("\n--- tool.invoke() with an invalid argument type (expected to fail validation) ---");
try {
  await universityInformationTool.invoke({ topic: 42 });
} catch (error) {
  console.log("Validation error:", error.message.split("\n")[0]);
}
