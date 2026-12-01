# Assignment 05 — AI Smart Expense Assistant

An Express backend with a **multi-tool LangChain agent** that answers natural-language questions
about spending, calculates the remaining budget and gives budgeting suggestions grounded in the
actual data. All numbers come from deterministic JavaScript functions — the LLM never does the
arithmetic.

## Setup

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Model identifier, e.g. `gemini-2.5-flash` |
| `PORT` | Optional, defaults to `3005` |

## Run

```bash
npm run demo:tools # calculations vs the reference table + tool.invoke(), no LLM or key needed
npm start          # http://localhost:3005 — tool names and inputs are logged here
npm run requests   # (second terminal) sends all acceptance-test prompts
npm test           # offline tests
```

## Endpoint

### `POST /expenses/chat`

| Field | Type | Rules |
| --- | --- | --- |
| `prompt` | string | Required, non-blank, max 1000 chars |
| `authorizeExpenseChanges` | boolean | **Optional (bonus)** — explicit user authorization for `add_expense`; default `false` |

```json
{ "prompt": "Where am I spending the most money and how much budget is left?" }
```

**200:**
```json
{ "response": "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500. Consider reducing discretionary shopping." }
```

| Status | When |
| --- | --- |
| 400 | Missing / blank / non-string `prompt`, non-boolean `authorizeExpenseChanges`, malformed JSON |
| 502 | Model failure, agent did not finish, or empty answer |

## Tools

| Tool | Input (Zod) | Output |
| --- | --- | --- |
| `get_total_expenses` | `{}` | `totalSpent`, formatted total, record count |
| `get_category_expenses` | `{ category: string }` | Category total, or `found: false` with the recorded categories |
| `get_expense_breakdown` | `{}` | Per-category totals (sorted), share %, `highestCategories` |
| `get_budget_status` | `{ proposedAmount?: positive finite number }` | Budget, total, remaining; with `proposedAmount`: `withinBudget`, `remainingAfter`, `exceedsBy` |
| `add_expense` *(bonus)* | `{ category: string, amount: positive finite number }` | Adds to in-memory data **only if the request authorized it** |

`get_budget_status` extends the contract with an **optional** `proposedAmount` (allowed by the brief)
so that "Can I spend another INR 8,000?" is answered with deterministic arithmetic: it exceeds the
budget by INR 1,500.

```
src/
  data.js             starter expenses (frozen) and monthly budget
  expenses.js         pure calculation functions (filter/reduce, integer-paise sums, INR formatting)
  store.js            in-memory store; starter array never mutated; resets on restart
  tools.js            the five tool() wrappers with Zod schemas and execution logging
  agent.js            ChatGoogle (temperature 0) + createAgent with all tools + system prompt
  expense-service.js  agent.invoke (authorization passed via run config), trace logging, final text
  agent-utils.js / validation.js / app.js / server.js
```

## Reference values (verified by `npm test` and `npm run demo:tools`)

| Category | Amount (INR) |
| --- | ---: |
| Food | 2,200 |
| Travel | 1,800 |
| Shopping | 5,500 |
| Entertainment | 2,200 |
| Utilities | 1,800 |
| **Total** | **13,500** |
| **Remaining budget** | **6,500** |

## Design notes

- **Deterministic numbers:** totals, groupings, remaining balance and the proposed-purchase check are
  computed in JavaScript. The system prompt forbids the model from estimating or calculating.
- **Grouping accumulates amounts**, not record counts; ties for the highest category are reported.
- **Unknown categories** return a consistent `found: false` result (not a silent zero) with the list
  of recorded categories, so "rent" is answered as "no recorded category".
- **Facts vs advice:** suggestions must be based on `get_expense_breakdown` and labelled as suggestions.
- **Multiple tool calls:** combined questions trigger several tools; no keyword routing is used.
- **Bonus authorization is enforced in code:** the `add_expense` callback checks
  `config.configurable.authorizeExpenseChanges`, which only the HTTP request body can set. The model
  cannot grant itself permission. Added expenses are stored in memory and **reset on restart**.

Example server log:
```
[tool] get_expense_breakdown input={} -> 5 categories, highest: shopping
[tool] get_budget_status input={} -> remaining INR 6,500
[expenses] 2 tool call(s): get_expense_breakdown({}) -> success, get_budget_status({}) -> success
```

## Acceptance tests

| Prompt | Expected result | Covered by |
| --- | --- | --- |
| How much have I spent? | INR 13,500 | `npm run requests`, `npm test` |
| How much did I spend on food? | INR 2,200 | `npm run requests`, `npm test` |
| Which category is highest? | Shopping | `npm run requests`, `npm test` |
| How much budget remains? | INR 6,500 | `npm run requests`, `npm test` |
| Can I spend another INR 8,000? | Exceeds budget by INR 1,500 | `npm run requests`, `npm test` |
| How can I reduce expenses? | Suggestions grounded in breakdown | `npm run requests` |
| How much did I spend on rent? | No recorded category | `npm run requests`, `npm test` |
| Bonus: add expense with / without authorization | Added / refused | `npm run requests`, `npm test` |

## Requirement checklist

- [x] Four independent custom tools with Zod schemas
- [x] JavaScript calculations, not LLM arithmetic
- [x] All tools registered with one agent
- [x] Multiple tool calls for combined questions
- [x] Unknown categories handled; suggestions grounded in data
- [x] Only final natural-language text returned
- [x] Bonus: `add_expense` with positive-amount validation and explicit authorization; resets on restart
