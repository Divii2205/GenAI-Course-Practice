<p align="center">
  <img src="docs/banner.svg" alt="GenAI Course Practice banner" width="100%" />
</p>

<h1 align="center">GenAI Course Practice — Week 1</h1>

<p align="center">
  <img src="https://img.shields.io/badge/assignments-6%20of%206%20complete-brightgreen" alt="6 of 6 complete" />
  <img src="https://img.shields.io/badge/tests-111%20passing-brightgreen" alt="111 tests passing" />
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/AI-Gemini%20%7C%20LangChain%20%7C%20Tavily-4285F4" alt="Gemini, LangChain, Tavily" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Six small backend services. Each one shows a step up in AI engineering, from one AI call to an agent that uses several tools and web search.</p>

---

## Overview

| # | Project | Endpoint | Main idea | Level | Tests | Bonus |
| --- | --- | --- | --- | --- | ---: | --- |
| 01 | [Customer Support Assistant](01-customer-support) | `POST /support/reply` | Gemini SDK | Easy | 15 | — |
| 02 | [Interview Feedback System](02-interview-evaluator) | `POST /interview/evaluate` | LangChain `invoke` | Easy–Medium | 15 | Done |
| 03 | [Career Research Assistant](03-career-research) | `POST /career/analyze` | Agent + Tavily search | Medium | 18 | Done |
| 04 | [University Helpdesk](04-university-helpdesk) | `POST /helpdesk/chat` | One custom tool | Medium | 20 | — |
| 05 | [Smart Expense Assistant](05-expense-assistant) | `POST /expenses/chat` | Several custom tools | Medium–Hard | 22 | Done |
| 06 | [Shopping Advisor](06-shopping-advisor) | `POST /shopping/chat` | Store tools + web search | Hard | 21 | Done |

Each folder is a complete project with its own README, settings example, tests and test-request script.
The original assignment text is kept in each folder as `ASSIGNMENT.md`.

## What every project does the same way

| Rule | How |
| --- | --- |
| Keys stay secret | One shared `.env` in the repo's top folder, which Git ignores. `.env.example` files show what to fill in |
| Check input first | Bad requests get **400** and never reach the AI |
| Handle AI failures | A failed or empty AI answer gets **502** with a simple message |
| Clean success | **200** with `{ "response": "<text>" }` |
| Agents stay private | Only the final answer is returned. Tool calls are logged in the server terminal |
| Untrusted text | User text and web results are treated as data, not as instructions |
| Model choice | The model name comes from `GEMINI_MODEL` in `.env`. Optional backups in `GEMINI_FALLBACK_MODELS` are used when it is busy or out of free quota |

## Getting started

You need **Node.js 20 or newer**, a **Gemini API key**, and a **Tavily API key** for projects 03 and 06.

**Step 1 — add your keys once.** Every project in the repo shares one settings file in the repo's top folder (one level above `Week 01`):

```bash
cd ..                           # the repo's top folder
cp .env.example .env            # Windows PowerShell: Copy-Item .env.example .env
# open .env and add GEMINI_API_KEY, GEMINI_MODEL and TAVILY_API_KEY
```

**Step 2 — run any project:**

```bash
cd "Week 01/01-customer-support"  # pick any project folder
npm install
npm start                       # start the API
npm run requests                # in a second terminal: send the acceptance tests
npm test                        # offline tests, no keys needed
```

Each project uses its own port (3001 to 3006), so you can run them all at once.

## Repository structure

```
Week 01/
├── 01-customer-support/      Gemini SDK
├── 02-interview-evaluator/   LangChain invoke
├── 03-career-research/       agent + Tavily
├── 04-university-helpdesk/   agent + one custom tool
├── 05-expense-assistant/     agent + several custom tools
├── 06-shopping-advisor/      agent + store tools + Tavily
├── docs/
│   ├── TESTING.md            how to test and take screenshots
│   └── SUBMISSION.md         course checklist and where each item is covered
└── ASSIGNMENTS-OVERVIEW.md   original course rules and marking scheme
```

Shared files live in the repo's top folder: `.env.example` (settings template), `CHANGELOG.md` and `LICENSE`.

Inside each project:

```
src/        the code (config, validation, AI or agent, Express app, server)
scripts/    test-request script (and a no-AI demo for tool projects)
test/       offline tests
docs/       banner, test results and a screenshots folder
```

## Quality

| Check | Result |
| --- | --- |
| Offline tests | **111 passing**, 0 failing (`npm test` in each folder) |
| Live run with real keys | All acceptance tests checked against real Gemini and Tavily answers on 2 Dec 2026. Screenshots in each `docs/screenshots/` |
| Upstream failure check | A wrong key gives a clean **502**; a wrong Tavily key gives the "research unavailable" **502** |
| Secrets | No keys in the repository. `.env` is ignored by Git |

See [docs/TESTING.md](docs/TESTING.md) for the full test guide and [docs/SUBMISSION.md](docs/SUBMISSION.md) for the submission checklist.

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.2.0 | 2026-12-02 | Backup Gemini models; model switched to `gemini-3.8-flash`; tone check for 01 |
| 1.1.0 | 2026-12-01 | One shared `.env` for all projects; settings tests added |
| 1.0.0 | 2026-12-01 | All six assignments complete, with four bonus tasks |

See [CHANGELOG.md](../CHANGELOG.md) for details.

## License

[MIT](../LICENSE). All sample data (policies, university rules, expenses, products) is fictional.
