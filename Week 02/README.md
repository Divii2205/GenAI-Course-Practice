<p align="center">
  <img src="../docs/banner.svg" alt="GenAI Course Practice banner" width="100%" />
</p>

<h1 align="center">Week 2 — Full-Stack AI Applications</h1>

<p align="center">
  <img src="https://img.shields.io/badge/assignments-3%20of%203%20complete-brightgreen" alt="3 of 3 complete" />
  <img src="https://img.shields.io/badge/tests-48%20passing-brightgreen" alt="48 tests passing" />
  <img src="https://img.shields.io/badge/stack-React%20%7C%20Express%20%7C%20MongoDB-47A248" alt="MERN" />
  <img src="https://img.shields.io/badge/AI-LangChain%20%2B%20Gemini-4285F4" alt="LangChain + Gemini" />
</p>

<p align="center">Three MERN apps where saved database records drive the AI, and code — not the AI — decides what gets saved.</p>

---

## Overview

| # | Project | What it does | Level | Tests | Bonus |
| --- | --- | --- | --- | ---: | --- |
| 01 | [StudyPilot — AI Plan Preview](01-study-plan-generator) | Preview an AI study plan, save only what the student approves | Medium | 21 | Done |
| 02 | [AI Interview Prep Workspace](02-interview-prep-workspace) | Profiles → AI questions → AI answer reviews, all saved | Medium | 14 | Done |
| 03 | [AI Project Review Dashboard](03-project-review-dashboard) | Rubric-based AI drafts with explicit human approval | Medium–Hard | 13 | Done |

The course brief is in [ASSIGNMENTS-OVERVIEW.md](ASSIGNMENTS-OVERVIEW.md); each project keeps its own brief as `ASSIGNMENT.md`.

## Shared design

| Rule | How |
| --- | --- |
| Separate layers | `config/`, `models/`, `prompts/`, `services/`, `controllers/`, `routes/` in every server |
| Settings | One shared `.env` in the repo's top folder (`GEMINI_*`, `MONGO_URI`). Each app uses its own database name |
| Check first | Business rules and ids are checked in JavaScript before any AI call |
| Real records as context | Prompts are built from documents read from MongoDB, never from client-supplied numbers |
| Save only success | Failed or empty AI answers save nothing (`502`) |
| Errors | `400` bad input · `404` missing · `409` conflict · `502` AI failed · `500` database |
| Backup models | If a Gemini model is busy or out of free quota, the next one in `GEMINI_FALLBACK_MODELS` answers |

## What the AI does vs what code enforces

| Project | The AI | JavaScript and MongoDB |
| --- | --- | --- |
| 01 | Writes the plan text | Day count, hour budget, 30-day limit, stale check (409), saving, no duplicates |
| 02 | Writes questions and feedback | Profile lookup, count 1–10, rubric choice, saving only good results |
| 03 | Writes draft feedback | Draft vs approved state, one approval only (409), submission status |

## Getting started

1. Copy `../.env.example` to `../.env` and fill in `GEMINI_API_KEY`, `GEMINI_MODEL` and `MONGO_URI` (MongoDB Atlas).
2. In a project's `server` folder: `npm install`, `npm run seed`, `npm start`.
3. In its `client` folder: `npm install`, `npm run dev`.

| Project | API | React app |
| --- | --- | --- |
| 01 | 8101 | 5201 |
| 02 | 8102 | 5202 |
| 03 | 8103 | 5203 |

## Docs

- [docs/TESTING.md](docs/TESTING.md) — offline tests, live run and evidence
- [docs/SUBMISSION.md](docs/SUBMISSION.md) — the course checklist and rubric, item by item
