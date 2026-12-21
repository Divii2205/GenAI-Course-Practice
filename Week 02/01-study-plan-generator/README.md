<p align="center">
  <img src="docs/banner.svg" alt="StudyPilot AI Plan Preview banner" width="100%" />
</p>

<h1 align="center">StudyPilot — AI Study Plan Preview</h1>

<p align="center">
  <img src="https://img.shields.io/badge/stack-MERN-47A248?logo=mongodb&logoColor=white" alt="MERN" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/LangChain-Gemini-1C3C3C" alt="LangChain Gemini" />
  <img src="https://img.shields.io/badge/tests-21%20passing-brightgreen" alt="21 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Students preview an AI study plan made from their saved goal. Nothing is saved until they approve it.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | Week 2 · 01 — Personalized AI Study Plan Generator (Medium) |
| Base project | StudyPilot, the class app (`level3/study-pilot-ai`). The first commit adds it unchanged |
| New endpoints | `POST /api/plans/preview`, `POST /api/plans/confirm` |
| AI model | Google Gemini through LangChain `ChatGoogle`, with backup models |
| Database | MongoDB Atlas (database `w2-study-pilot`) |
| Ports | API `8101` · React app `5201` |
| Status | Complete, including the bonus |

## Features

- **Preview first** — the AI writes a day-wise plan, but nothing is saved yet.
- **Regenerate freely** — each preview is new and still saves nothing.
- **Edit, then confirm** — the student can change the draft. Only the approved text is saved, with `source: "ai"`.
- **Real numbers** — days and hours come from the saved goal and are worked out in JavaScript, not by the AI.
- **Date rules** — past deadlines and plans over 30 days are rejected before any AI call.
- **Stale check** — if the goal changed after the preview, confirm returns **409** and asks for a new preview.
- **Bonus** — a preview id stops the same preview from being saved twice.
- **Also fixed** — the class chat saved the AI's reply with role `system`; it is now `assistant`.

## Screenshots

See the gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Preview in the browser: nothing saved yet | ![Preview in the browser: nothing saved yet](docs/screenshots/ui-02-preview-not-saved.png) |
| Database: 1 confirmed AI plan | ![Database: 1 confirmed AI plan](docs/screenshots/api-13-database-w2-study-pilot-5-studygoal-1-studyplan.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

You need **Node.js 20+**, a **Gemini API key** and a **MongoDB Atlas** connection string.

1. In the repo's top folder, copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`, `GEMINI_MODEL` and `MONGO_URI`.
2. Start the API:
   ```bash
   cd "Week 02/01-study-plan-generator/server"
   npm install
   npm run seed      # adds sample goals (synthetic data)
   npm start         # http://localhost:8101
   ```
3. Start the React app in a second terminal:
   ```bash
   cd "Week 02/01-study-plan-generator/client"
   npm install
   npm run dev       # http://localhost:5201
   ```

## Scripts

| Folder | Command | What it does | Needs keys? |
| --- | --- | --- | --- |
| server | `npm start` | Starts the API | Yes |
| server | `npm test` | Offline tests with an in-memory MongoDB | No |
| server | `npm run seed` | Adds the sample goals from the brief | Database only |
| server | `npm run requests` | Runs every acceptance scenario against the running API | Yes |
| server | `npm run db` | Prints the saved goals and plans | Database only |
| client | `npm run dev` | Starts the React app | — |
| client | `npm test` | Tests for the preview helpers | No |

## API

### `POST /api/plans/preview`

```json
{ "goalId": "<saved goal id>" }
```

`200` — nothing is saved:

```json
{ "goalId": "…", "days": 5, "availableHours": 7.5, "goalVersion": "2026-12-16T06:00:00.000Z", "previewId": "…", "generatedPlan": "Day 1: …" }
```

### `POST /api/plans/confirm`

```json
{ "goalId": "…", "goalVersion": "<from preview>", "previewId": "<from preview>", "generatedPlan": "<approved text>" }
```

`201` — the saved StudyPlan (`source: "ai"`). Confirming the same `previewId` again returns `200` with `duplicate: true` and saves nothing new.

| Code | When |
| --- | --- |
| `400` | Bad goal id, blank or too-long text (over 50,000 characters), missing version, past deadline, more than 30 days |
| `404` | The goal does not exist |
| `409` | The goal was edited after the preview |
| `502` | The AI failed or returned an empty plan (nothing saved) |
| `500` | Database error |

The class routes (`/api/goals`, `/api/plans`, `/api/ai/chat`) still work. The old `/api/plans/generate`, which saved straight away, is replaced by preview + confirm.

## Architecture

```mermaid
flowchart LR
  UI[Plans page] -->|preview| P[POST /plans/preview]
  P --> G[(StudyGoal)]
  P --> C[calendar.js: days and hours]
  C -->|valid| AI[Planner prompt + Gemini]
  AI -->|draft only| UI
  UI -->|approved text| F[POST /plans/confirm]
  F --> V{goal updatedAt same?}
  V -- no --> E[409]
  V -- yes --> S[(StudyPlan source: ai)]
```

| Who decides | What |
| --- | --- |
| JavaScript and MongoDB | Goal lookup, inclusive day count, total hours, 30-day limit, stale check, what gets saved, duplicates |
| The AI | The wording of the day-by-day plan, inside the budget it is given |

A prompt can ask the AI to respect the budget, but it cannot guarantee it. Hard rules (dates, limits, saving) are enforced in code.

### Project structure

```
01-study-plan-generator/
├── server/
│   ├── app.js / index.js          Express app and start-up
│   ├── config/                    env.js (shared .env), db.js
│   ├── controllers/planPreview.js preview + confirm (new)
│   ├── utils/calendar.js          day and hour rules (new)
│   ├── prompts/GoalPrompt.js      planner prompt (budget added)
│   ├── services/                  llm (with backup models), planner, memory
│   ├── models/                    StudyGoal, StudyPlan (+ previewId)
│   ├── routes/ · scripts/ · test/
└── client/src/pages/AiPlanPreview.jsx   preview, edit and confirm panel (new)
```

## Data models

| StudyGoal | Type | Notes |
| --- | --- | --- |
| `subject`, `topics` | string, string[] | Topics must not be empty |
| `deadline` | Date | Counted in UTC days |
| `hoursPerDay` | number | 0.5 to 24 |
| `proficiency` | Beginner / Intermediate / Advanced | |
| `updatedAt` | Date | Used as the preview "version" |

| StudyPlan | Type | Notes |
| --- | --- | --- |
| `goalId` | ObjectId → StudyGoal | |
| `generatedPlan` | string | Up to 50,000 characters |
| `source` | manual / ai | `ai` for confirmed previews |
| `previewId` | string, unique | Bonus: one save per preview |

## Quality and tests

`npm test` runs **17 server tests** (real in-memory MongoDB, fake AI) and **4 client tests**.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Goal four days after today, 1.5 h/day | 5 inclusive days, 7.5 hours | tests + `npm run requests` |
| Deadline today | One-day plan | tests + `npm run requests` |
| Past deadline or over 30 days | 400, no AI call | tests + `npm run requests` |
| Preview and regenerate | No new StudyPlan | tests + `npm run requests` |
| Confirm preview | One saved plan with the right goalId | tests + `npm run requests` |
| Goal edited after preview | 409 | tests + `npm run requests` |
| Invalid / unknown id | 400 / 404 | tests + `npm run requests` |
| Empty AI answer | 502, nothing saved | tests |

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-16 | Preview, confirm, stale check and duplicate protection |

## License

MIT — see [LICENSE](../../LICENSE). StudyPilot starter code is from the course repository. All data is synthetic.
