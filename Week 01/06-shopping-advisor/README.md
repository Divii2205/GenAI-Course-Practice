<p align="center">
  <img src="docs/banner.svg" alt="AI Shopping Advisor banner" width="100%" />
</p>

<h1 align="center">AI Shopping Advisor</h1>

<p align="center">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/LangChain-agent-1C3C3C" alt="LangChain agent" />
  <img src="https://img.shields.io/badge/search-Tavily-5B5BD6" alt="Tavily" />
  <img src="https://img.shields.io/badge/tests-21%20passing-brightgreen" alt="21 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Helps shoppers find products in our store that fit their budget, checks stock, and compares store prices with prices online.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | 06 — AI Shopping Advisor and Market Comparison Agent (Hard) |
| Endpoint | `POST /shopping/chat` |
| AI model | Google Gemini, through LangChain `ChatGoogle` |
| Agent | LangChain `createAgent` (an agent is an AI that can decide to call tools) |
| Tools | 3 store tools + 1 bonus tool + Tavily web search |
| Default port | `3006` |
| Status | Complete, including the bonus |

## Features

- **Model fallback** — if a Gemini model is busy or its free daily quota is used up, the next model in your list answers. Real errors are never hidden.
- **Store lookups** — find a product by name, filter by category, price and RAM, and check stock.
- **Exact numbers** — all filtering and price totals are done in JavaScript, not by the AI.
- **Stock safety** — out-of-stock products are shown but never offered as "buy now".
- **Web comparison** — uses Tavily search only when you ask about online prices or the market.
- **Real links only** — any link the AI did not get from the search is removed before you see it.
- **Honest comparisons** — says when an online listing may be a different model or setup.
- **Bonus** — `calculate_bundle_price` adds up several products and checks them against a budget.

## Screenshots

From a live run with real keys (2 December 2026). See the full gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Example response: Price of macbook air | ![Price of macbook air](docs/screenshots/01-price-of-macbook-air.png) |
| Server log with real tool calls | ![Server log](docs/screenshots/server-log.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

You need **Node.js 20 or newer**, a **Gemini API key** and a **Tavily API key**.

1. Install packages:
   ```bash
   npm install
   ```
2. Add your keys **once** in the shared settings file in the repo's top folder (two levels up).
   All six projects read it:
   ```bash
   cd ../..
   cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
   cd "Week 01/06-shopping-advisor"
   ```
3. Open the top folder's `.env` and fill in the values:

   | Name | What to put |
   | --- | --- |
   | `GEMINI_API_KEY` | Your Gemini key |
   | `GEMINI_MODEL` | Model name, for example `gemini-3.8-flash` |
   | `GEMINI_FALLBACK_MODELS` | Optional. Backup models, separated by commas, used when the main model is busy or out of free quota |
   | `TAVILY_API_KEY` | Your Tavily key |

   This project runs on port `3006`. To change it, or to use different keys for this project only,
   copy this folder's `.env.example` to `.env` and edit it. Values there take priority.

4. Start the server:
   ```bash
   npm start
   ```

## Scripts

| Command | What it does | Needs keys? |
| --- | --- | --- |
| `npm start` | Starts the API | Yes |
| `npm run dev` | Starts the API and restarts on file changes | Yes |
| `npm test` | Runs the offline tests | No |
| `npm run demo:tools` | Shows the store rules and tools working, without AI | No |
| `npm run requests` | Sends all acceptance-test questions to the running server | Yes |

## API

### `POST /shopping/chat`

Request:
```json
{ "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?" }
```

Success (`200`):
```json
{ "response": "The ASUS Vivobook costs INR 55,000, has 16GB RAM and is in stock. The Dell Inspiron also meets the budget and RAM requirements but is out of stock." }
```

Errors:

| Code | When |
| --- | --- |
| `400` | `prompt` is missing, empty, not text, longer than 1000 characters, or the JSON is broken |
| `502` | The AI service failed or gave an empty answer |

`GET /health` returns `{ "status": "ok" }`.

## Architecture

```mermaid
flowchart LR
  U[Client] -->|POST /shopping/chat| A[Express app]
  A -->|checks input| V{Valid?}
  V -- no --> E[400 error]
  V -- yes --> G[LangChain agent + Gemini]
  G -->|store facts| T1[search_product / filter_products / check_stock]
  G -->|bundle totals| T2[calculate_bundle_price]
  G -->|online prices only| T3[Tavily web search]
  T1 & T2 --> C[(Store catalogue)]
  G --> L[Remove links not found by search]
  L -->|final text only| U
```

How a request flows:

1. Express checks the request. Bad input gets a `400` and never reaches the AI.
2. The agent reads the question and decides which tools to call.
3. Store questions use the store tools. Online price questions also use Tavily.
4. Every tool call is printed in the server terminal.
5. Links in the answer are checked against the real search results.
6. Only the final answer text is sent back.

### Project structure

```
06-shopping-advisor/
├── src/
│   ├── config.js            reads keys and settings from .env
│   ├── data.js              the store catalogue (fictional)
│   ├── catalog.js           store rules: lookup, filter, stock, bundle price
│   ├── tools.js             the 4 store tools with Zod input checks
│   ├── agent.js             Gemini model, Tavily tool, agent and its rules
│   ├── shopping-service.js  runs the agent, logs tools, checks links
│   ├── agent-utils.js       helpers for reading the agent's messages
│   ├── validation.js        checks the request body
│   ├── app.js               Express routes and error handling
│   └── server.js            starts the server
├── scripts/                 demo-tools.js, send-test-requests.js
├── test/                    offline tests
└── docs/                    banner and test-result images
```

## Data models

**Product** (store catalogue)

| Field | Type | Example | Notes |
| --- | --- | --- | --- |
| `id` | number | `2` | |
| `name` | string | `ASUS Vivobook` | |
| `category` | string | `laptop` | `laptop` or `accessories` |
| `price` | number | `55000` | INR |
| `stock` | number | `5` | `0` means out of stock |
| `ram` | string | `16GB` | Accessories have no RAM |

**Tools**

| Tool | Input | Returns |
| --- | --- | --- |
| `search_product` | `productName` (text) | Product details, or `ambiguous` / `not_found` |
| `filter_products` | `category`, `maxPrice` (optional, includes that price), `minRamGB` (optional) | Matching products with stock and a `purchasable` flag |
| `check_stock` | `productName` (text) | Stock count and availability |
| `calculate_bundle_price` *(bonus)* | `items` (name + quantity), `budget` (optional) | Line totals, grand total, budget check, stock problems |
| `tavily_search` | `query` (text) | Web results with links |

Design choices:

- RAM like `"16GB"` is turned into the number `16` before comparing. A product with no RAM never meets a RAM rule.
- The filter still returns out-of-stock items, marked `purchasable: false`, so the AI can mention them honestly.
- A name that matches more than one product returns `ambiguous`, and the AI asks which one you mean.

## Quality and tests

`npm test` runs **21 offline tests** — no keys or internet needed. They drive the real agent loop with a scripted model and a fake search tool.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Price of MacBook Air? | Store lookup: INR 90,000 | tests + `npm run requests` |
| Laptops under or equal to INR 60,000? | Lenovo, ASUS and Dell; stock shown | tests + `npm run requests` |
| Is Dell Inspiron available? | Out of stock | tests + `npm run requests` |
| Recommend an available 16GB laptop within INR 60,000 | ASUS Vivobook | tests + `npm run requests` |
| Compare ASUS Vivobook with online prices | Store tool + Tavily; model may differ | tests + `npm run requests` |
| Laptop and accessories within INR 60,000 | Several lookups and a budget-aware answer | tests (bundle) + `npm run requests` |
| What is an operating system? | Direct answer, no tools | tests + `npm run requests` |

Requirement checklist:

- [x] Three separate store tools with Zod input checks
- [x] Store tools and Tavily registered with one agent
- [x] Category, budget and RAM filters in JavaScript; max price is inclusive
- [x] Out-of-stock products never offered as buyable now
- [x] Web search only for market research or comparisons
- [x] Store prices kept apart from online prices, with real source links
- [x] No exact like-for-like claims when model details are missing
- [x] Several tool calls supported; only the final text returned
- [x] Bonus: bundle price tool with budget check

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-01 | First complete version, including the bonus tool |

## License

MIT — see [LICENSE](../../LICENSE). Store prices and stock are fictional.
