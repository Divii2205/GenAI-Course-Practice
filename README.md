# AI Engineering — Week 1 Assignments

Six independent Node.js + Express backends. Each one is a separate project with its own
`package.json`, `.env.example`, README, tests and test-request script.

| # | Folder | Endpoint | Primary concept |
| --- | --- | --- | --- |
| 01 | [01-customer-support](01-customer-support) | `POST /support/reply` | Native Gemini SDK (`@google/genai`) |
| 02 | [02-interview-evaluator](02-interview-evaluator) | `POST /interview/evaluate` | LangChain `llm.invoke()` |
| 03 | [03-career-research](03-career-research) | `POST /career/analyze` | `createAgent` + Tavily search |
| 04 | [04-university-helpdesk](04-university-helpdesk) | `POST /helpdesk/chat` | One custom tool (Zod) |
| 05 | [05-expense-assistant](05-expense-assistant) | `POST /expenses/chat` | Multiple custom tools |
| 06 | [06-shopping-advisor](06-shopping-advisor) | `POST /shopping/chat` | Internal tools + Tavily |

The original assignment briefs are kept in each folder as `ASSIGNMENT.md`, and the common rules
and rubric are in [ASSIGNMENTS-OVERVIEW.md](ASSIGNMENTS-OVERVIEW.md).

## Requirements

- Node.js 20 or newer (developed on Node 22)
- A Gemini API key (all assignments)
- A Tavily API key (assignments 03 and 06 only)

## Running any assignment

```bash
cd 01-customer-support        # or any other assignment folder
npm install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
# edit .env and add your keys + model name
npm start                     # starts the API
npm test                      # offline tests (no API key or network needed)
npm run requests              # in a second terminal: sends the acceptance-test requests
```

## Common rules followed by every assignment

- API keys are read from environment variables only; `.env` is git-ignored and each project ships a
  `.env.example` with placeholders.
- Requests are validated before any model call. Invalid input → **HTTP 400**; failed upstream AI
  calls or empty answers → **HTTP 502**; success → **HTTP 200** with `{ "response": "<text>" }`.
- Agents return only the final AI message text. Tool calls and tool results are logged to the
  terminal for verification but never sent to the client.
- User text and web search results are treated as data, not instructions.
- The model identifier comes from `GEMINI_MODEL` in the environment.
