// Offline tests: business logic, the tool, and the REAL createAgent loop driven by a scripted model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgent } from "langchain";
import { AIMessage } from "@langchain/core/messages";
import { ScriptedChatModel, toolCall } from "./helpers/scripted-model.js";
import { getUniversityInformation, AVAILABLE_TOPICS } from "../src/lookup.js";
import { universityInformationTool } from "../src/tools.js";
import { SYSTEM_PROMPT } from "../src/agent.js";
import { createHelpdeskService } from "../src/helpdesk-service.js";
import { createApp } from "../src/app.js";
import { validatePromptRequest } from "../src/validation.js";
import { universityInformation } from "../src/data.js";

test("lookup normalises case/spaces, maps aliases and returns not-found for unknown topics", () => {
  assert.deepEqual(getUniversityInformation("  LIBRARY "), {
    found: true,
    topic: "library",
    information: "The library is open from 8 AM to 10 PM.",
  });
  assert.equal(getUniversityInformation("exams").topic, "examination");
  assert.equal(getUniversityInformation("Late Submissions").topic, "assignments");
  const missing = getUniversityInformation("hostel wifi");
  assert.equal(missing.found, false);
  assert.deepEqual(missing.availableTopics, AVAILABLE_TOPICS);
});

test("lookup reads the data, so changing the data changes the answer", () => {
  const changed = [{ topic: "library", information: "The library is open 24 hours." }];
  assert.equal(getUniversityInformation("library", changed).information, "The library is open 24 hours.");
});

test("tool.invoke validates input with Zod", async () => {
  assert.equal(JSON.parse(await universityInformationTool.invoke({ topic: "fees" })).information, "The semester fee payment deadline is December 5.");
  assert.equal(JSON.parse(await universityInformationTool.invoke({ topic: "hostel" })).found, false);
  await assert.rejects(() => universityInformationTool.invoke({ topic: 42 }));
  await assert.rejects(() => universityInformationTool.invoke({ topic: "   " }));
  assert.equal(universityInformationTool.name, "get_university_information");
});

test("system prompt lists topic names but does not paste the policies", () => {
  for (const topic of AVAILABLE_TOPICS) assert.ok(SYSTEM_PROMPT.includes(topic));
  for (const { information } of universityInformation) assert.ok(!SYSTEM_PROMPT.includes(information));
});

function buildService(responses) {
  const model = new ScriptedChatModel(responses);
  const agent = createAgent({ model, tools: [universityInformationTool], systemPrompt: SYSTEM_PROMPT });
  return { answer: createHelpdeskService(agent), model };
}

test("agent: multi-topic question triggers two tool calls and returns only the final text", async () => {
  const { answer, model } = buildService([
    new AIMessage({
      content: "",
      tool_calls: [
        { id: "c1", name: "get_university_information", args: { topic: "examination" } },
        { id: "c2", name: "get_university_information", args: { topic: "fees" } },
      ],
    }),
    "End-term exams begin on December 15 and fees are due by December 5.",
  ]);
  const text = await answer("When are exams and fees due?");
  assert.equal(text, "End-term exams begin on December 15 and fees are due by December 5.");

  // The second model turn received both tool results as evidence.
  const toolResults = model.received[1].filter((m) => m.type === "tool").map((m) => JSON.parse(m.content));
  assert.deepEqual(toolResults.map((r) => r.topic), ["examination", "fees"]);
});

test("agent: unknown topic reaches the model as a not-found result", async () => {
  const { answer, model } = buildService([
    toolCall("get_university_information", { topic: "hostel wifi" }),
    "Sorry, that information is not available. Please contact the university administration.",
  ]);
  await answer("What is the hostel Wi-Fi password?");
  const toolResult = JSON.parse(model.received[1].find((m) => m.type === "tool").content);
  assert.equal(toolResult.found, false);
});

test("agent: a run that never finishes with text is reported as an error", async () => {
  const { answer } = buildService([toolCall("get_university_information", { topic: "library" })]);
  await assert.rejects(() => answer("library?")); // keeps requesting tools until the recursion limit
});

test("prompt validation", () => {
  assert.equal(validatePromptRequest({ prompt: " Is 70% attendance enough? " }).value.prompt, "Is 70% attendance enough?");
  assert.equal(validatePromptRequest({ prompt: "" }).ok, false);
  assert.equal(validatePromptRequest({ prompt: 5 }).ok, false);
  assert.equal(validatePromptRequest({}).ok, false);
  assert.equal(validatePromptRequest({ prompt: "x".repeat(1001) }).ok, false);
});

test("HTTP: 200, 400 and 502 behaviour", async () => {
  const run = async (answerQuestion, body) => {
    const server = createApp({ answerQuestion }).listen(0);
    await new Promise((r) => server.once("listening", r));
    try {
      const res = await fetch(`http://127.0.0.1:${server.address().port}/helpdesk/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return { status: res.status, json: await res.json() };
    } finally {
      await new Promise((r) => server.close(r));
    }
  };
  assert.deepEqual(await run(async () => "Yes, the library is open until 10 PM.", { prompt: "Library at 9 PM?" }), {
    status: 200,
    json: { response: "Yes, the library is open until 10 PM." },
  });
  assert.equal((await run(async () => "x", { prompt: "  " })).status, 400);
  assert.equal((await run(async () => { throw new Error("upstream"); }, { prompt: "fees?" })).status, 502);
});
