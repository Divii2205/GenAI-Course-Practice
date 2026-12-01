// Offline tests: deterministic calculations, the tools, and the REAL createAgent loop with a scripted model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgent } from "langchain";
import { AIMessage } from "@langchain/core/messages";
import { ScriptedChatModel, toolCall } from "./helpers/scripted-model.js";
import { starterExpenses, monthlyBudget } from "../src/data.js";
import { getTotalExpenses, getCategoryExpenses, getExpenseBreakdown, getBudgetStatus, formatINR } from "../src/expenses.js";
import { createExpenseStore } from "../src/store.js";
import { createExpenseTools } from "../src/tools.js";
import { SYSTEM_PROMPT } from "../src/agent.js";
import { createExpenseService } from "../src/expense-service.js";
import { validateExpenseRequest } from "../src/validation.js";
import { createApp } from "../src/app.js";

test("calculations match the reference table", () => {
  const breakdown = Object.fromEntries(getExpenseBreakdown(starterExpenses).categories.map((c) => [c.category, c.totalSpent]));
  assert.deepEqual(breakdown, { food: 2200, travel: 1800, shopping: 5500, entertainment: 2200, utilities: 1800 });
  assert.equal(getTotalExpenses(starterExpenses).totalSpent, 13500);
  assert.equal(getBudgetStatus(starterExpenses, monthlyBudget).remaining, 6500);
  assert.deepEqual(getExpenseBreakdown(starterExpenses).highestCategories, ["shopping"]);
  assert.equal(getCategoryExpenses(starterExpenses, " FOOD ").totalSpent, 2200);
  assert.equal(formatINR(13500), "INR 13,500");
});

test("proposed purchase of INR 8,000 exceeds the budget by INR 1,500", () => {
  const { proposedPurchase } = getBudgetStatus(starterExpenses, monthlyBudget, 8000);
  assert.equal(proposedPurchase.withinBudget, false);
  assert.equal(proposedPurchase.exceedsBy, 1500);
  assert.equal(proposedPurchase.remainingAfter, -1500);
  assert.equal(getBudgetStatus(starterExpenses, monthlyBudget, 6500).proposedPurchase.withinBudget, true);
});

test("unknown category, empty data and an already-exceeded budget", () => {
  const rent = getCategoryExpenses(starterExpenses, "rent");
  assert.equal(rent.found, false);
  assert.deepEqual(rent.recordedCategories, ["entertainment", "food", "shopping", "travel", "utilities"]);

  assert.equal(getTotalExpenses([]).totalSpent, 0);
  assert.deepEqual(getExpenseBreakdown([]).highestCategories, []);

  const over = getBudgetStatus([{ id: 1, category: "travel", amount: 25000 }], monthlyBudget);
  assert.equal(over.overBudget, true);
  assert.equal(over.remaining, -5000);
});

test("ties are reported and grouping sums amounts (not record counts)", () => {
  const tie = getExpenseBreakdown([
    { id: 1, category: "food", amount: 100 },
    { id: 2, category: "travel", amount: 60 },
    { id: 3, category: "travel", amount: 40 },
  ]);
  assert.deepEqual(tie.highestCategories, ["food", "travel"]);
});

test("read-only functions never mutate the starter array", () => {
  const snapshot = JSON.stringify(starterExpenses);
  getExpenseBreakdown(starterExpenses);
  getBudgetStatus(starterExpenses, monthlyBudget, 100);
  assert.equal(JSON.stringify(starterExpenses), snapshot);
  assert.ok(Object.isFrozen(starterExpenses));
});

test("tools: Zod validation and structured output", async () => {
  const { required } = createExpenseTools(createExpenseStore());
  const [total, category, , budget] = required;
  assert.deepEqual(required.map((t) => t.name), ["get_total_expenses", "get_category_expenses", "get_expense_breakdown", "get_budget_status"]);
  assert.equal(JSON.parse(await total.invoke({})).totalSpent, 13500);
  assert.equal(JSON.parse(await category.invoke({ category: "rent" })).found, false);
  assert.equal(JSON.parse(await budget.invoke({ proposedAmount: 8000 })).proposedPurchase.exceedsBy, 1500);
  await assert.rejects(() => budget.invoke({ proposedAmount: -5 }));
  await assert.rejects(() => budget.invoke({ proposedAmount: Infinity }));
  await assert.rejects(() => category.invoke({ category: "" }));
});

function buildService(responses, store = createExpenseStore()) {
  const tools = createExpenseTools(store);
  const model = new ScriptedChatModel(responses);
  const agent = createAgent({ model, tools: [...tools.required, tools.addExpense], systemPrompt: SYSTEM_PROMPT });
  return { answer: createExpenseService(agent), model, store };
}

test("agent: combined question uses two tools and returns only the final text", async () => {
  const { answer, model } = buildService([
    new AIMessage({
      content: "",
      tool_calls: [
        { id: "a", name: "get_expense_breakdown", args: {} },
        { id: "b", name: "get_budget_status", args: {} },
      ],
    }),
    "Shopping is your highest category at INR 5,500. You have INR 6,500 left.",
  ]);
  const text = await answer({ prompt: "Where am I spending the most money and how much budget is left?" });
  assert.equal(text, "Shopping is your highest category at INR 5,500. You have INR 6,500 left.");
  const results = model.received[1].filter((m) => m.type === "tool").map((m) => JSON.parse(m.content));
  assert.deepEqual(results[0].highestCategories, ["shopping"]);
  assert.equal(results[1].remaining, 6500);
});

test("bonus: add_expense is refused without authorization and allowed with it", async () => {
  const addCall = () => toolCall("add_expense", { category: "food", amount: 300 });

  const refused = buildService([addCall(), "Authorization is required."]);
  await refused.answer({ prompt: "Add a food expense of 300", authorizeExpenseChanges: false });
  assert.equal(refused.store.getExpenses().length, 10, "data unchanged");
  assert.equal(JSON.parse(refused.model.received[1].at(-1).content).added, false);

  const allowed = buildService([addCall(), "Added."]);
  await allowed.answer({ prompt: "Add a food expense of 300", authorizeExpenseChanges: true });
  assert.equal(allowed.store.getExpenses().length, 11);
  assert.equal(getTotalExpenses(allowed.store.getExpenses()).totalSpent, 13800);
  assert.equal(starterExpenses.length, 10, "starter array untouched");
});

test("store rejects non-positive or non-finite amounts", () => {
  const store = createExpenseStore();
  assert.throws(() => store.addExpense({ category: "food", amount: 0 }), RangeError);
  assert.throws(() => store.addExpense({ category: "food", amount: NaN }), RangeError);
});

test("request validation", () => {
  assert.deepEqual(validateExpenseRequest({ prompt: " How much? " }).value, { prompt: "How much?", authorizeExpenseChanges: false });
  assert.equal(validateExpenseRequest({ prompt: "" }).ok, false);
  assert.equal(validateExpenseRequest({ prompt: "x", authorizeExpenseChanges: "yes" }).ok, false);
});

test("HTTP: 200, 400 and 502 behaviour", async () => {
  const run = async (answerExpenseQuestion, body) => {
    const server = createApp({ answerExpenseQuestion }).listen(0);
    await new Promise((r) => server.once("listening", r));
    try {
      const res = await fetch(`http://127.0.0.1:${server.address().port}/expenses/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return { status: res.status, json: await res.json() };
    } finally {
      await new Promise((r) => server.close(r));
    }
  };
  assert.deepEqual(await run(async () => "You spent INR 13,500.", { prompt: "How much have I spent?" }), {
    status: 200,
    json: { response: "You spent INR 13,500." },
  });
  assert.equal((await run(async () => "x", {})).status, 400);
  assert.equal((await run(async () => { throw new Error("down"); }, { prompt: "total?" })).status, 502);
  assert.equal((await run(async () => "", { prompt: "total?" })).status, 502);
});
