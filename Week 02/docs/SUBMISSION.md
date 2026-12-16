# Week 2 submission checklist

Every item from the course rules ([ASSIGNMENTS-OVERVIEW.md](../ASSIGNMENTS-OVERVIEW.md)) and where it is covered.

## Course checklist

| Course item | Status | Where |
| --- | --- | --- |
| Separate folder per assignment | Done | `01-…`, `02-…`, `03-…` |
| Source code, package manifests, `.gitignore`, `.env.example`, setup README with API contracts | Done | Every project folder (`server/package.json`, `client/package.json`, README "API" section) |
| At least five tested scenarios per assignment, including negative cases | Done | `npm run requests` (9–11 scenarios each) + offline tests |
| Screenshots or sanitized request/response evidence | See `docs/screenshots` | Each project's `docs/screenshots` folder |
| Evidence of model invocation and MongoDB persistence | See `docs/screenshots` | Server logs show which model replied; `npm run db` shows saved documents |
| No real secrets or private data | Done | `.env` ignored by Git; synthetic seed data only |
| What the model does vs what JavaScript/database logic enforces | Done | Each README ("Architecture") and [Week 2 README](../README.md) |

## Common rules

| Rule | Status |
| --- | --- |
| JavaScript, React, Express, Mongoose, MongoDB, LangChain Gemini | Done |
| Reuse StudyPilot where indicated | Done — Assignment 01 starts from the unchanged class code (first commit) |
| Model config, prompts, services, controllers and models kept separate | Done |
| Environment variables and `.env.example`; no committed credentials | Done |
| Validate business rules before calling the model | Done — tests check "no AI call" for invalid input |
| Real database records as context; no hardcoded AI output | Done |
| Plain-text model responses | Done |
| Local synthetic data only | Done |

## Rubric

| Criterion | Marks | How this work meets it |
| --- | ---: | --- |
| Core MERN functionality and persistence | 30 | Every API contract implemented; data saved and read back after refresh |
| AI integration and prompt design | 25 | Reusable LangChain layer with backup models; separate prompts per role; data marked as untrusted |
| Grounding and functional correctness | 20 | Prompts built from saved records; numbers and state changes in JavaScript |
| Validation and failure handling | 15 | 400/404/409/502/500 with tests for each |
| Code organization, tests and documentation | 10 | 48 offline tests, layered servers, full READMEs |

## Bonus tasks

| Project | Bonus | Status |
| --- | --- | --- |
| 01 | Stop duplicate confirmation (preview id) | Done |
| 02 | Rubric selector (conceptual / coding) | Done |
| 03 | Second draft for comparison without overwriting the approved review | Done |
