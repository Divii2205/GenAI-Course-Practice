// Offline tests: a scripted model and a fake tavily_search tool drive the REAL createAgent loop.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgent, tool } from "langchain";
import * as z from "zod";
import { ScriptedChatModel, toolCall } from "./helpers/scripted-model.js";
import { createCareerService, ResearchUnavailableError } from "../src/career-service.js";
import { createApp } from "../src/app.js";
import { SYSTEM_PROMPT, buildUserMessage } from "../src/agent.js";
import { validateCareerRequest } from "../src/validation.js";
import { removeUnverifiedUrls, parseSearchResult } from "../src/agent-utils.js";

const profile = {
  targetRole: "Backend Developer",
  currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
  experienceLevel: "Fresher",
  location: "India",
};

// Stand-in for TavilySearch: same tool name and the same result shape ({ results: [{ url, ... }] }).
function fakeSearch(result) {
  const queries = [];
  const search = tool(
    async ({ query }) => {
      queries.push(query);
      return result;
    },
    { name: "tavily_search", description: "Web search", schema: z.object({ query: z.string() }) }
  );
  return { search, queries };
}

const GOOD_RESULTS = {
  query: "backend developer fresher india",
  results: [
    { url: "https://jobs.example.com/backend-1", title: "Backend Developer", content: "Node.js, SQL, Docker" },
    { url: "https://careers.example.org/node", title: "Node Engineer", content: "REST APIs, AWS" },
  ],
};

function buildService(modelResponses, searchResult = GOOD_RESULTS) {
  const { search, queries } = fakeSearch(searchResult);
  const model = new ScriptedChatModel(modelResponses);
  const agent = createAgent({ model, tools: [search], systemPrompt: SYSTEM_PROMPT });
  return { analyze: createCareerService(agent), queries, model };
}

test("validation: required strings, skills array (empty allowed), optional weeksAvailable", () => {
  assert.equal(validateCareerRequest(profile).ok, true);
  assert.equal(validateCareerRequest(profile).value.weeksAvailable, 4);
  assert.equal(validateCareerRequest({ ...profile, currentSkills: [] }).ok, true);
  assert.equal(validateCareerRequest({ ...profile, targetRole: undefined }).ok, false);
  assert.equal(validateCareerRequest({ ...profile, currentSkills: "Node.js" }).ok, false);
  assert.equal(validateCareerRequest({ ...profile, currentSkills: ["Node.js", 5] }).ok, false);
  assert.equal(validateCareerRequest({ ...profile, location: "  " }).ok, false);
  assert.equal(validateCareerRequest({ ...profile, weeksAvailable: 8 }).value.weeksAvailable, 8);
  assert.equal(validateCareerRequest({ ...profile, weeksAvailable: 0 }).ok, false);
  assert.equal(validateCareerRequest({ ...profile, weeksAvailable: 2.5 }).ok, false);
  assert.deepEqual(validateCareerRequest({ ...profile, currentSkills: ["React", "react "] }).value.currentSkills, ["React"]);
});

test("user message carries the profile; beginners are labelled", () => {
  const msg = buildUserMessage({ ...profile, currentSkills: [], weeksAvailable: 6 }, new Date("2026-12-01"));
  assert.match(msg, /Today's date: 2026-12-01/);
  assert.match(msg, /Current skills: None \(complete beginner\)/);
  assert.match(msg, /6-week roadmap/);
});

test("agent searches, then returns only the final text with retrieved sources kept", async () => {
  const final = "1. Current market requirements ...\n6. Sources\n- https://jobs.example.com/backend-1\n- https://careers.example.org/node.";
  const { analyze, queries } = buildService([
    toolCall("tavily_search", { query: "backend developer fresher requirements India 2026" }),
    final,
  ]);
  const text = await analyze({ ...profile, weeksAvailable: 4 });
  assert.equal(text, final);
  assert.deepEqual(queries, ["backend developer fresher requirements India 2026"]);
});

test("fabricated URLs that were not in the search results are removed", async () => {
  const { analyze } = buildService([
    toolCall("tavily_search", { query: "q" }),
    "Sources: https://jobs.example.com/backend-1 and https://made-up.example.net/fake-report.",
  ]);
  const text = await analyze({ ...profile, weeksAvailable: 4 });
  assert.equal(text, "Sources: https://jobs.example.com/backend-1 and [unverified link removed].");
});

test("search failure is reported instead of returning unsupported claims", async () => {
  const { analyze } = buildService(
    [toolCall("tavily_search", { query: "q" }), "Here is the market: ..."],
    { error: "Tavily API unreachable" }
  );
  await assert.rejects(() => analyze({ ...profile, weeksAvailable: 4 }), ResearchUnavailableError);

  const noSearch = buildService(["I already know the market, no search needed."]);
  await assert.rejects(() => noSearch.analyze({ ...profile, weeksAvailable: 4 }), ResearchUnavailableError);
});

test("helpers: search-result parsing and URL normalisation", () => {
  assert.deepEqual(parseSearchResult(JSON.stringify(GOOD_RESULTS)).urls.length, 2);
  assert.equal(parseSearchResult(JSON.stringify({ error: "x" })).ok, false);
  assert.equal(parseSearchResult("not json").ok, false);
  assert.equal(removeUnverifiedUrls("see https://a.com/x/.", ["https://a.com/x"]).removed.length, 0);
});

async function withServer(analyzeCareer, fn) {
  const server = createApp({ analyzeCareer }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const post = (url, body) =>
  fetch(`${url}/career/analyze`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

test("HTTP: 200 with final text, 400 on invalid input, 502 on search failure or agent error", async () => {
  let calls = 0;
  await withServer(async () => {
    calls += 1;
    return "Final roadmap";
  }, async (url) => {
    const ok = await post(url, profile);
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { response: "Final roadmap" });
    assert.equal((await post(url, { ...profile, targetRole: "" })).status, 400);
  });
  assert.equal(calls, 1, "invalid request never reached the agent");

  await withServer(async () => {
    throw new ResearchUnavailableError("All web searches failed.");
  }, async (url) => {
    const res = await post(url, profile);
    assert.equal(res.status, 502);
    assert.match((await res.json()).error, /research is currently unavailable/);
  });

  await withServer(async () => {
    throw new Error("Gemini timeout");
  }, async (url) => {
    assert.equal((await post(url, profile)).status, 502);
  });
});
