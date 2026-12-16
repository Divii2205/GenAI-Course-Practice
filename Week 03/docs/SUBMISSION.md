# Week 3 submission checklist

Every item from the course rules ([ASSIGNMENTS-OVERVIEW.md](../ASSIGNMENTS-OVERVIEW.md)) and where it is covered.

## Course checklist

| Course item | Status | Where |
| --- | --- | --- |
| Clearly labelled Week 3 milestones | Done | Folders `01-memory-tutor`, `02-multi-chat-ui`, `03-persistent-memory`, one commit each |
| Code, manifests, `.env.example`, `.gitignore`, README with run steps and API contracts | Done | Every project folder |
| Stateless vs memory-enabled behaviour | Done | `01` stages + `npm run trace` |
| At least two conversation ids, New Chat, restart persistence | Done | `npm run requests` (01, 03), React app (02, 03), restart check (03) |
| Five or more test cases per assignment, incl. invalid input and failed responses | Done | Offline tests (10–15 server tests each) + `npm run requests` |
| Sanitized Postman/browser evidence | See `docs/screenshots` | Each project's `docs/screenshots` folder |
| 03: synthetic database records + how history becomes model messages | Done | `npm run db`; README section "How history becomes model input" |
| Remaining limits: RAM lifetime, authorization, concurrent turns, growing context | Done | [Week 3 README](../README.md) and each project README ("Known limits") |

## Common rules

| Rule | Status |
| --- | --- |
| Plain JavaScript, Express, LangChain Gemini, React, Mongoose; memory built by hand | Done — no memory library |
| Previous user and assistant messages explicitly included in model requests | Done — `buildMessages()` |
| System prompt separate from history; current question exactly once | Done — tested |
| Validate prompt and id (1–100 letters, digits, `-`, `_`) | Done — tested |
| Synthetic data, local single-user app, ids are not authentication | Done — stated in every README |
| No sliding window, summaries, RAG, embeddings or MCP | Not used, as instructed |

## Rubric

| Criterion | Marks | How this work meets it |
| --- | ---: | --- |
| Required features and correct history selection | 30 | Only the matching id's history is sent; tested for isolation |
| Memory implementation and LLM context assembly | 25 | Array → Map → MongoDB, all with the same chronological input |
| Isolation and persistence/state behaviour | 20 | Per-id Map, per-chat UUIDs in React, MongoDB restart check |
| Validation, failure handling and safe test data | 15 | 400/404/502/500; history unchanged on failure; synthetic data |
| Tests, code quality and documentation | 10 | 55 offline tests, small modules, full READMEs |

## Bonus tasks

| Project | Bonus | Status |
| --- | --- | --- |
| 01 | Dependency-free unit tests for the memory service | Done |
| 02 | Delete/clear a chat (local + server, explained) | Done |
| 03 | Chats reopen after a browser refresh (history GET routes + React) | Done |
