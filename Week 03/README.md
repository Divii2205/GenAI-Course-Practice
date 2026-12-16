<p align="center">
  <img src="../docs/banner.svg" alt="GenAI Course Practice banner" width="100%" />
</p>

<h1 align="center">Week 3 — Conversation Memory</h1>

<p align="center">
  <img src="https://img.shields.io/badge/assignments-3%20of%203%20complete-brightgreen" alt="3 of 3 complete" />
  <img src="https://img.shields.io/badge/tests-55%20passing-brightgreen" alt="55 tests passing" />
  <img src="https://img.shields.io/badge/memory-Array%20→%20Map%20→%20MongoDB-47A248" alt="Array, Map, MongoDB" />
  <img src="https://img.shields.io/badge/AI-LangChain%20%2B%20Gemini-4285F4" alt="LangChain + Gemini" />
</p>

<p align="center">LLMs forget everything between requests. These three milestones build chat memory step by step.</p>

---

## Milestones

| # | Project | Memory | Level | Tests | Bonus |
| --- | --- | --- | --- | ---: | --- |
| 01 | [Memory-Enabled Coding Tutor](01-memory-tutor) | Stateless → one array → Map per id (server RAM) | Easy–Medium | 15 | Done |
| 02 | [Multi-Conversation Chat UI](02-multi-chat-ui) | React chats with UUIDs + 01's Map server | Medium | 22 | Done |
| 03 | [Persistent Conversation History](03-persistent-memory) | MongoDB Conversation + Message collections | Medium–Hard | 18 | Done |

Each milestone is its own folder (a copy carried forward), so the Array/Map version and the database version can be checked separately. The course brief is in [ASSIGNMENTS-OVERVIEW.md](ASSIGNMENTS-OVERVIEW.md).

## The one idea behind all three

The model only knows what is in the request. Every chat request is built as:

```
[ system prompt ]  +  [ this conversation's earlier user/assistant messages ]  +  [ the current question, once ]
```

| Milestone | Where the earlier messages come from |
| --- | --- |
| 01 | A `Map` in server RAM, keyed by conversation id |
| 02 | Same; the browser picks the id (one per chat) |
| 03 | MongoDB, read with an async query for that id |

## Known limits (all milestones)

| Limit | Status |
| --- | --- |
| RAM lifetime | 01 and 02 lose history on restart. 03 keeps it in MongoDB |
| Authorization | Ids separate conversations but are **not** logins. Local, single-user classroom app, synthetic data only |
| Concurrent turns | Two requests for the same id at the same time may both read the same history |
| Growing context | History is never trimmed or summarised, so long chats grow without limit |

## Getting started

1. Copy `../.env.example` to `../.env`; fill in `GEMINI_API_KEY`, `GEMINI_MODEL` (and `MONGO_URI` for 03).
2. Each project: `server` → `npm install`, `npm start`; for 02 and 03 also `client` → `npm install`, `npm run dev`.

| Project | API | React app |
| --- | --- | --- |
| 01 | 8201 | — |
| 02 | 8202 | 5302 |
| 03 | 8203 | 5303 |

## Docs

- [docs/TESTING.md](docs/TESTING.md) — tests, live run, restart and evidence
- [docs/SUBMISSION.md](docs/SUBMISSION.md) — course checklist and rubric, item by item
