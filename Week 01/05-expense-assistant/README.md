<p align="center">
  <img src="docs/banner.svg" alt="AI Smart Expense Assistant banner" width="100%" />
</p>

<h1 align="center">AI Smart Expense Assistant</h1>

<p align="center">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/LangChain-agent-1C3C3C" alt="LangChain agent" />
  <img src="https://img.shields.io/badge/tools-4%20%2B%20bonus-3E67B1" alt="4 tools plus bonus" />
  <img src="https://img.shields.io/badge/tests-22%20passing-brightgreen" alt="22 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Answers questions about your spending in plain English. Every number is calculated by code, not guessed by the AI.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | 05 — AI Smart Expense Assistant (Medium–Hard) |
| Endpoint | `POST /expenses/chat` |
| AI model | Google Gemini, through LangChain `ChatGoogle` |
| Agent | LangChain `createAgent` (an AI that can decide to call tools) |
| Tools | 4 calculation tools + 1 bonus tool |
| Web search | None |
| Default port | `3005` |
| Status | Complete, including the bonus |

## Features

- **Model fallback** — if a Gemini model is busy or its free daily quota is used up, the next model in your list answers. Real errors are never hidden.
- **Exact numbers** — totals, category sums and the remaining budget are worked out in JavaScript.
- **Four separate tools** — total, one category, full breakdown and budget status.
- **Combined questions** — "Where do I spend most and how much is left?" uses two tools.
- **"Can I afford it?"** — the budget tool accepts an extra amount and says if it fits, and by how much it doesn't.
- **Unknown categories** — "rent" gets a clear "nothing recorded" answer, not a made-up zero.
- **Grounded tips** — saving tips are based on the real breakdown and labelled as suggestions.
- **Bonus** — `add_expense` adds a new expense, but only if the request says the user allowed it.

## Screenshots

From a live run with real keys (2 December 2026). See the full gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Example response: How much have i spent | ![How much have i spent](docs/screenshots/01-prompt-how-much-have-i-spent.png) |
| Server log with real tool calls | ![Server log](docs/screenshots/server-log.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

You need **Node.js 20 or newer** and a **Gemini API key**.

1. Install packages:
   ```bash
   npm install
   ```
2. Add your keys **once** in the shared settings file in the repo's top folder (two levels up).
   All six projects read it:
   ```bash
   cd ../..
   cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
   cd "Week 01/05-expense-assistant"
   ```
3. Open the top folder's `.env` and fill in the values:

   | Name | What to put |
   | --- | --- |
   | `GEMINI_API_KEY` | Your Gemini key |
   | `GEMINI_MODEL` | Model name, for example `gemini-3.8-flash` |
   | `GEMINI_FALLBACK_MODELS` | Optional. Backup models, separated by commas, used when the main model is busy or out of free quota |

   This project runs on port `3005`. To change it, or to use different keys for this project only,
   copy this folder's `.env.example` to `.env` and edit it. Values there take priority.

4. Start the server:
   ```bash
   npm start
   ```

## Scripts

| Command | What it does | Needs a key? |
| --- | --- | --- |
| `npm start` | Starts the API | Yes |
| `npm run dev` | Starts the API and restarts on file changes | Yes |
| `npm test` | Runs the offline tests | No |
| `npm run demo:tools` | Shows every calculation next to the reference values, without AI | No |
| `npm run requests` | Sends all acceptance-test questions to the running server | Yes |

## API

### `POST /expenses/chat`

| Field | Type | Rules |
| --- | --- | --- |
| `prompt` | text | Required, not empty, up to 1000 characters |
| `authorizeExpenseChanges` | true / false | **Optional (bonus).** Must be `true` before `add_expense` may change data. Default `false` |

Request:
```json
{ "prompt": "Where am I spending the most money and how much budget is left?" }
```

Success (`200`):
```json
{ "response": "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500. Consider reducing discretionary shopping." }
```

Errors:

| Code | When |
| --- | --- |
| `400` | `prompt` is missing, empty or not text; `authorizeExpenseChanges` is not true/false; or the JSON is broken |
| `502` | The AI failed, did not finish, or gave an empty answer |

## Architecture

```mermaid
flowchart LR
  U[Client] -->|POST /expenses/chat| A[Express app]
  A --> V{Valid input?}
  V -- no --> E[400 error]
  V -- yes --> G[LangChain agent + Gemini]
  G <--> T1[get_total_expenses]
  G <--> T2[get_category_expenses]
  G <--> T3[get_expense_breakdown]
  G <--> T4[get_budget_status]
  G <-->|only if allowed| T5[add_expense]
  T1 & T2 & T3 & T4 & T5 --> S[(In-memory expenses)]
  G -->|final text only| U
```

How a request flows:

1. Express checks the request. Bad input gets a `400`.
2. The agent picks the tools it needs. It may call several.
3. Each tool runs plain JavaScript on the expense list and returns exact numbers.
4. The agent writes the answer from those numbers. Only the final text is sent back.
5. Each tool name and input is printed in the server terminal.

### Project structure

```
05-expense-assistant/
├── src/
│   ├── config.js           reads the key and model name from .env
│   ├── data.js             starting expenses and the monthly budget
│   ├── expenses.js         all calculations (filter and reduce)
│   ├── store.js            in-memory list; resets when the server restarts
│   ├── tools.js            the five tools with Zod input checks
│   ├── agent.js            Gemini model, agent and its rules
│   ├── expense-service.js  runs the agent and passes the permission flag
│   ├── agent-utils.js      helpers for reading the agent's messages
│   ├── validation.js       checks the request body
│   ├── app.js              Express routes and error handling
│   └── server.js           starts the server
├── scripts/                demo-tools.js, send-test-requests.js
├── test/                   offline tests
└── docs/                   banner, test results, screenshots
```

## Data models

**Expense**

| Field | Type | Example |
| --- | --- | --- |
| `id` | number | `1` |
| `category` | string | `food` |
| `amount` | number | `450` (INR) |

Monthly budget: **INR 20,000**. All amounts are INR and belong to one month.

**Tools**

| Tool | Input | Returns |
| --- | --- | --- |
| `get_total_expenses` | nothing | Total spent and number of expenses |
| `get_category_expenses` | `category` (text) | Category total, or `found: false` with the list of real categories |
| `get_expense_breakdown` | nothing | Total per category (highest first), share of spending, highest category |
| `get_budget_status` | `proposedAmount` (optional, positive) | Budget, spent, remaining; with an amount: fits or not, and by how much |
| `add_expense` *(bonus)* | `category`, `amount` (positive) | Added expense, or a refusal if not allowed |

`get_budget_status` adds an **optional** `proposedAmount`. The brief allows this so the "another INR 8,000" question is answered by code.

### Reference values (checked by tests)

| Category | Amount (INR) |
| --- | ---: |
| Food | 2,200 |
| Travel | 1,800 |
| Shopping | 5,500 |
| Entertainment | 2,200 |
| Utilities | 1,800 |
| **Total** | **13,500** |
| **Remaining budget** | **6,500** |

### Bonus: how permission works

- The AI cannot give itself permission. The check is in the code, not in the AI's instructions.
- Permission comes only from `"authorizeExpenseChanges": true` in the request body.
- Without it, `add_expense` refuses and the data does not change.
- Added expenses are kept in memory only. They **reset when the server restarts**.

## Quality and tests

`npm test` runs **22 offline tests**. They check every reference value, the over-budget case, unknown categories, that the starting data never changes, the permission check, and the HTTP responses.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| How much have I spent? | INR 13,500 | tests + `npm run requests` |
| How much did I spend on food? | INR 2,200 | tests + `npm run requests` |
| Which category is highest? | Shopping | tests + `npm run requests` |
| How much budget remains? | INR 6,500 | tests + `npm run requests` |
| Can I spend another INR 8,000? | Over budget by INR 1,500 | tests + `npm run requests` |
| How can I reduce expenses? | Tips based on the breakdown | `npm run requests` |
| How much did I spend on rent? | No such category recorded | tests + `npm run requests` |
| Bonus: add an expense with / without permission | Added / refused | tests + `npm run requests` |

Requirement checklist:

- [x] Four separate custom tools with Zod input checks
- [x] JavaScript does the maths, not the AI
- [x] All tools registered with one agent
- [x] Several tool calls for combined questions
- [x] Unknown categories handled; tips based on real data
- [x] Only the final text returned
- [x] Bonus: `add_expense` with positive-amount checks and real permission; resets on restart

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-01 | First complete version, including the bonus |

## License

MIT — see [LICENSE](../../LICENSE).
