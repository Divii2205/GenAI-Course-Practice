// Offline tests: store business rules, tools, and the REAL createAgent loop with a scripted model
// and a fake tavily_search tool (no API keys or network needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAgent, tool } from "langchain";
import { AIMessage } from "@langchain/core/messages";
import * as z from "zod";
import { ScriptedChatModel, toolCall } from "./helpers/scripted-model.js";
import { searchProduct, filterProducts, checkStock, calculateBundle, parseRamGB, resolveProduct } from "../src/catalog.js";
import { storeTools, filterProductsTool, searchProductTool } from "../src/tools.js";
import { SYSTEM_PROMPT } from "../src/agent.js";
import { createShoppingService } from "../src/shopping-service.js";
import { createApp } from "../src/app.js";
import { products } from "../src/data.js";

test("search_product: existing (case/space-insensitive), partial, unknown and ambiguous names", () => {
  assert.equal(searchProduct("  macbook AIR ").product.price, 90000);
  assert.equal(searchProduct("vivobook").product.name, "ASUS Vivobook");
  assert.equal(searchProduct("iPhone 15").status, "not_found");
  assert.deepEqual(resolveProduct("m"), {
    status: "ambiguous",
    query: "m",
    matches: ["MacBook Air", "Logitech Mouse", "Mechanical Keyboard"],
  });
  assert.equal(searchProduct("").status, "not_found");
});

test("check_stock: zero stock is reported as not available", () => {
  const dell = checkStock("Dell Inspiron");
  assert.equal(dell.inStock, false);
  assert.match(dell.availability, /Out of stock/);
  assert.equal(checkStock("Logitech Mouse").stock, 20);
});

test("filter_products: maxPrice is inclusive and stock is disclosed", () => {
  const result = filterProducts({ category: "Laptops", maxPrice: 60000 });
  assert.deepEqual(result.matches.map((m) => m.name), ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
  const dell = result.matches.find((m) => m.name === "Dell Inspiron");
  assert.equal(dell.price, 60000, "price equal to the budget is included");
  assert.equal(dell.purchasable, false);
  assert.equal(result.purchasableCount, 2);
});

test("filter_products: RAM filter, unavailable RAM requirement, accessories without RAM, unknown category", () => {
  const sixteen = filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 });
  assert.deepEqual(sixteen.matches.map((m) => [m.name, m.purchasable]), [["ASUS Vivobook", true], ["Dell Inspiron", false]]);
  assert.equal(filterProducts({ category: "laptop", minRamGB: 32 }).matchCount, 0);
  assert.equal(filterProducts({ category: "accessories", minRamGB: 8 }).matchCount, 0);
  assert.equal(filterProducts({ category: "accessories" }).matchCount, 2);
  assert.equal(filterProducts({ category: "phones" }).found, false);
  assert.equal(parseRamGB("16 GB"), 16);
  assert.equal(parseRamGB(undefined), null);
});

test("bonus calculate_bundle_price: totals, budget check and stock problems", () => {
  const bundle = calculateBundle({
    items: [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 },
      { productName: "Mechanical Keyboard", quantity: 1 },
    ],
    budget: 60000,
  });
  assert.equal(bundle.total, 60000);
  assert.equal(bundle.withinBudget, true);
  assert.equal(bundle.allItemsAvailable, true);

  const bad = calculateBundle({ items: [{ productName: "Dell Inspiron", quantity: 1 }, { productName: "MacBook Air", quantity: 5 }], budget: 100000 });
  assert.equal(bad.allItemsAvailable, false);
  assert.equal(bad.problems.length, 2);
  assert.equal(bad.overBudgetBy, 410000);
});

test("tools validate input with Zod and never mutate the catalogue", async () => {
  const snapshot = JSON.stringify(products);
  assert.deepEqual(storeTools.map((t) => t.name), ["search_product", "filter_products", "check_stock", "calculate_bundle_price"]);
  assert.equal(JSON.parse(await searchProductTool.invoke({ productName: "MacBook Air" })).product.priceFormatted, "INR 90,000");
  await assert.rejects(() => filterProductsTool.invoke({ category: "laptop", maxPrice: -1 }));
  await assert.rejects(() => filterProductsTool.invoke({ category: "laptop", minRamGB: 0 }));
  await assert.rejects(() => filterProductsTool.invoke({ category: "laptop", maxPrice: Number.NaN }));
  assert.equal(JSON.stringify(products), snapshot);
});

function fakeTavily(result) {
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

function buildService(responses, tavilyResult = { results: [{ url: "https://shop.example.com/asus-vivobook", title: "ASUS Vivobook 15", content: "Rs 52,990" }] }) {
  const { search, queries } = fakeTavily(tavilyResult);
  const model = new ScriptedChatModel(responses);
  const agent = createAgent({ model, tools: [...storeTools, search], systemPrompt: SYSTEM_PROMPT });
  return { answer: createShoppingService(agent), queries, model };
}

test("agent: internal-only query uses store tools and no web search", async () => {
  const { answer, queries, model } = buildService([
    toolCall("filter_products", { category: "laptop", maxPrice: 60000, minRamGB: 16 }),
    "The ASUS Vivobook (INR 55,000, 16GB) is in stock. The Dell Inspiron fits but is out of stock.",
  ]);
  const text = await answer("Recommend an available 16GB laptop within INR 60,000");
  assert.match(text, /ASUS Vivobook/);
  assert.equal(queries.length, 0);
  const evidence = JSON.parse(model.received[1].at(-1).content);
  assert.equal(evidence.purchasableCount, 1);
});

test("agent: comparison uses both the store tool and web search; fake links are removed", async () => {
  const { answer, queries } = buildService([
    new AIMessage({
      content: "",
      tool_calls: [
        { id: "s1", name: "search_product", args: { productName: "ASUS Vivobook" } },
        { id: "w1", name: "tavily_search", args: { query: "ASUS Vivobook 16GB price India" } },
      ],
    }),
    "In our store: INR 55,000. Online: Rs 52,990 at https://shop.example.com/asus-vivobook and https://invented.example.net/deal. Configurations may differ.",
  ]);
  const text = await answer("Compare ASUS Vivobook with online prices");
  assert.equal(queries.length, 1);
  assert.match(text, /https:\/\/shop\.example\.com\/asus-vivobook/);
  assert.match(text, /\[unverified link removed\]/);
  assert.ok(!text.includes("invented.example.net"));
});

test("agent: general question answered directly without tools", async () => {
  const { answer, model } = buildService(["An operating system manages hardware and software resources."]);
  assert.match(await answer("What is an operating system?"), /operating system/);
  assert.equal(model.received.length, 1);
});

test("HTTP: 200, 400 and 502 behaviour", async () => {
  const run = async (answerShoppingQuestion, body) => {
    const server = createApp({ answerShoppingQuestion }).listen(0);
    await new Promise((r) => server.once("listening", r));
    try {
      const res = await fetch(`http://127.0.0.1:${server.address().port}/shopping/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return { status: res.status, json: await res.json() };
    } finally {
      await new Promise((r) => server.close(r));
    }
  };
  assert.deepEqual(await run(async () => "The MacBook Air costs INR 90,000.", { prompt: "Price of MacBook Air?" }), {
    status: 200,
    json: { response: "The MacBook Air costs INR 90,000." },
  });
  assert.equal((await run(async () => "x", { prompt: "" })).status, 400);
  assert.equal((await run(async () => { throw new Error("down"); }, { prompt: "hi" })).status, 502);
});
