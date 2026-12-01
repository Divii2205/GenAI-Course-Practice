# Submission checklist

This maps every item from the course rules ([ASSIGNMENTS-OVERVIEW.md](../ASSIGNMENTS-OVERVIEW.md)) to where it is covered.

## Course submission checklist

| Course item | Status | Where |
| --- | --- | --- |
| Separate folder or entry file for each assignment | Done | `01-…` to `06-…`, each with `src/server.js` |
| Source code, `package.json`, `.gitignore` and `.env.example` | Done | In every project folder |
| README with setup, run commands and endpoint docs | Done | `README.md` in every project folder |
| At least five tested requests per assignment | Done | `npm run requests` sends 7–11 requests per project |
| Screenshots of responses | **You need to add these** | Run the requests with your keys and save images in each `docs/screenshots/` folder |
| For agents, terminal logs showing real tool calls | Built in; **screenshot needed** | Projects 03–06 print every tool call in the server terminal |
| No secrets or personal data in commits or screenshots | Done for code | `.env` is ignored. Check your screenshots before sharing |

## Common rules

| Rule | Status | How |
| --- | --- | --- |
| JavaScript and Express; no frontend, database, RAG, embeddings, memory or LangGraph | Done | Plain Express + LangChain `createAgent` |
| Keys in environment variables, never committed | Done | One shared `.env` (ignored by Git); `.env.example` files have placeholders |
| Check input before calling the AI; 400 for bad input | Done | `validation.js` in every project; tests prove the AI is not called |
| 502 for failed AI calls or empty answers | Done | Every `app.js`; tests cover both cases |
| 200 with a non-empty `response` string | Done | Every `app.js` |
| Agents return only the final AI text | Done | `getFinalText` in `agent-utils.js` |
| Search results and user text treated as data | Done | Prompts mark them as data; links not found by search are removed (03, 06) |
| Model name from the environment | Done | `GEMINI_MODEL` |

## Marking scheme coverage

| Criterion | Marks | How this work meets it |
| --- | ---: | --- |
| Core functionality | 30 | Every endpoint matches its API contract and passes its acceptance tests |
| LLM or agent implementation | 25 | Uses the right tool for each step: SDK → `invoke` → agent + search → custom tools → several tools + search |
| Response accuracy and relevance | 20 | Facts come from policy, tools or search. Numbers come from JavaScript, not the AI |
| Validation and error handling | 15 | Field checks, Zod tool checks, 400/413/502 handling, broken-JSON handling |
| Code quality and documentation | 10 | Small single-purpose files, 105 offline tests, full READMEs and docs |

## Bonus tasks

| Project | Bonus | Status |
| --- | --- | --- |
| 02 | Optional reference answer | Done |
| 03 | `weeksAvailable` | Done |
| 05 | `add_expense` with checks and real permission | Done |
| 06 | Bundle price tool with budget check | Done |

## Final steps before you submit

1. Add your keys once to the shared `.env` in the main folder. Then in each project folder: `npm install`, `npm start` and `npm run requests`.
2. Save the screenshots (responses, plus server logs for 03–06).
3. Check no key or personal data is visible in any screenshot.
4. Commit the screenshots and push.
