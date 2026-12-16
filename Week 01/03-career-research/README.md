<p align="center">
  <img src="docs/banner.svg" alt="AI Career Research Assistant banner" width="100%" />
</p>

<h1 align="center">AI Career Research Assistant</h1>

<p align="center">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/LangChain-agent-1C3C3C" alt="LangChain agent" />
  <img src="https://img.shields.io/badge/search-Tavily-5B5BD6" alt="Tavily" />
  <img src="https://img.shields.io/badge/tests-18%20passing-brightgreen" alt="18 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Looks up what employers want right now, compares it with a student's skills, and builds a week-by-week learning plan.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | 03 — AI Career Research Assistant (Medium) |
| Endpoint | `POST /career/analyze` |
| AI model | Google Gemini, through LangChain `ChatGoogle` |
| Agent | LangChain `createAgent` (an AI that can decide to call tools) |
| Tools | Tavily web search |
| Default port | `3003` |
| Status | Complete, including the bonus |

## Features

- **Model fallback** — if a Gemini model is busy or its free daily quota is used up, the next model in your list answers. Real errors are never hidden.
- **Live research** — searches the web for current job requirements for the role and location.
- **Six-part answer** — market needs, current strengths, skill gaps, a roadmap, project ideas and sources.
- **Beginner friendly** — an empty skills list is treated as a complete beginner.
- **Evidence first** — if every search fails, the API says so instead of guessing.
- **Real links only** — any link the AI did not get from the search is removed.
- **Bonus** — send `weeksAvailable` to get a roadmap of that length (default is four weeks).

## Screenshots

From a live run with real keys (2 December 2026). See the full gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Example response: Frontend role react skills | ![Frontend role react skills](docs/screenshots/01-frontend-role-react-skills.png) |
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
   cd "Week 01/03-career-research"
   ```
3. Open the top folder's `.env` and fill in the values:

   | Name | What to put |
   | --- | --- |
   | `GEMINI_API_KEY` | Your Gemini key |
   | `GEMINI_MODEL` | Model name, for example `gemini-3.8-flash` |
   | `GEMINI_FALLBACK_MODELS` | Optional. Backup models, separated by commas, used when the main model is busy or out of free quota |
   | `TAVILY_API_KEY` | Your Tavily key |

   This project runs on port `3003`. To change it, or to use different keys for this project only,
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
| `npm run requests` | Sends all acceptance-test profiles to the running server | Yes |

## API

### `POST /career/analyze`

| Field | Type | Rules |
| --- | --- | --- |
| `targetRole` | text | Required, not empty |
| `currentSkills` | list of text | Required. Can be empty `[]`. Each item must be non-empty text. Repeats are removed |
| `experienceLevel` | text | Required, not empty |
| `location` | text | Required, not empty |
| `weeksAvailable` | whole number | **Optional (bonus).** 1 to 24. Default `4` |

Request:
```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```

Success (`200`): `{ "response": "<text>" }`. The text has these numbered parts:

1. Current market requirements (from search)
2. Existing strengths
3. Skill gaps and priorities
4. A four-week learning roadmap (or `weeksAvailable` weeks)
5. Project recommendations
6. Sources — links the search really returned

Errors:

| Code | When |
| --- | --- |
| `400` | A text field is missing or empty, `currentSkills` is not a list of text, `weeksAvailable` is invalid, or the JSON is broken |
| `502` | Every search failed or no search ran — the message says research is unavailable and no analysis was made. Also used when the AI fails |

## Architecture

```mermaid
flowchart LR
  U[Client] -->|POST /career/analyze| A[Express app]
  A --> V{Valid profile?}
  V -- no --> E[400 error]
  V -- yes --> G[LangChain agent + Gemini]
  G <-->|2-3 searches| T[Tavily web search]
  G --> C{Any search worked?}
  C -- no --> F[502: research unavailable]
  C -- yes --> L[Remove links not found by search]
  L -->|final text only| U
```

How a request flows:

1. Express checks the profile. Bad input gets a `400`.
2. The agent runs 2–3 searches about the role, location and in-demand skills.
3. The server checks the trace (the list of steps the agent took). If no search worked, it stops with a clear `502`.
4. Links in the answer are checked against the real search results.
5. Only the final answer text is sent back. Each search is printed in the server terminal.

### Project structure

```
03-career-research/
├── src/
│   ├── config.js          reads keys and settings from .env
│   ├── validation.js      checks the profile
│   ├── agent.js           Gemini model, Tavily tool, agent and its rules
│   ├── career-service.js  runs the agent, checks evidence and links
│   ├── agent-utils.js     helpers for reading the agent's messages
│   ├── app.js             Express routes and error handling
│   └── server.js          starts the server
├── scripts/               send-test-requests.js
├── test/                  offline tests
└── docs/                  banner, test results, screenshots
```

## Data models

**Student profile**

| Field | Type | Example |
| --- | --- | --- |
| `targetRole` | string | `Backend Developer` |
| `currentSkills` | string[] | `["JavaScript", "Node.js"]` |
| `experienceLevel` | string | `Fresher` |
| `location` | string | `India` |
| `weeksAvailable` | number (optional) | `8` |

**Tavily settings:** up to 5 results per search, general topic, basic depth.

## Quality and tests

`npm test` runs **18 offline tests**. They drive the real agent loop with a scripted model and a fake search tool, so no keys are needed.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Frontend role, React skills | Frontend roadmap | `npm run requests` |
| Backend role, Node.js skills | Backend roadmap | `npm run requests` |
| AI Engineer, no AI skills | Beginner-friendly plan | `npm run requests` |
| Different target location | Research for that place | `npm run requests` |
| Search failure | Clear error | tests |
| Missing target role | HTTP 400 | tests + `npm run requests` |
| Bonus: `weeksAvailable: 8` | 8-week plan | tests + `npm run requests` |

To see a real search failure, start the server with a wrong `TAVILY_API_KEY` and send any valid request.

Requirement checklist:

- [x] LangChain `createAgent()` with Tavily Search
- [x] Required fields checked; `currentSkills` is a list of text (empty allowed)
- [x] Research before market claims
- [x] Findings compared with the student's skills and location
- [x] No made-up jobs, numbers or links
- [x] Weak evidence or search failure is reported
- [x] Only the final agent text returned
- [x] Bonus: `weeksAvailable`

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-01 | First complete version, including the bonus |

## License

MIT — see [LICENSE](../../LICENSE).
