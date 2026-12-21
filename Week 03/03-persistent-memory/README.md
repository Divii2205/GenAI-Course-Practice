<p align="center">
  <img src="docs/banner.svg" alt="Persistent AI Conversation History banner" width="100%" />
</p>

<h1 align="center">Persistent AI Conversation History</h1>

<p align="center">
  <img src="https://img.shields.io/badge/stack-MERN-47A248?logo=mongodb&logoColor=white" alt="MERN" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/LangChain-Gemini-1C3C3C" alt="LangChain Gemini" />
  <img src="https://img.shields.io/badge/tests-18%20passing-brightgreen" alt="18 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">The tutor's conversations are saved in MongoDB, so they survive a server restart and can be reopened by id.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | Week 3 · 03 — Persistent AI Conversation History (Medium–Hard) |
| Builds on | Week 3 · 02 (same chat API and React UI) |
| Endpoints | `POST /api/tutor/chat` (unchanged), `GET /api/conversations`, `GET /api/conversations/:id/messages`, `DELETE /api/tutor/conversations/:id` |
| Database | MongoDB Atlas (database `w3-tutor-memory`) |
| Ports | API `8203` · React app `5303` |
| Status | Complete, including the bonus |

## Features

- **MongoDB instead of RAM** — Conversation and Message collections replace the Map.
- **Only this conversation** — history is read with an async query for the one id, as lean `{ role, content }` objects.
- **Correct order** — sorted by `createdAt`, then `_id` when two timestamps are equal.
- **Safe writes** — after a successful answer: upsert the conversation (the title is set once, from the first prompt), then insert both messages. The API waits for the writes before reporting success.
- **Clear errors** — AI failures return **502** and write nothing; database failures return **500**, never a false success.
- **History API** — list conversations (latest first) and read one conversation's messages. No AI calls.
- **Bonus** — the React chat list is reloaded from these routes, so chats reopen after a browser refresh.

## Screenshots

See the gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| After a server restart, history comes from MongoDB | ![After a server restart, history comes from MongoDB](docs/screenshots/api-09-after-a-server-restart-same-id-history-comes-from-mongodb.png) |
| Saved chat reopened after a browser refresh | ![Saved chat reopened after a browser refresh](docs/screenshots/ui-09-reopen-saved-chat.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

1. In the repo's top folder, copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`, `GEMINI_MODEL` and `MONGO_URI`.
2. API:
   ```bash
   cd "Week 03/03-persistent-memory/server"
   npm install
   npm start          # http://localhost:8203
   npm run requests   # second terminal; then restart the server and run the printed RESTART_ID command
   npm run db         # shows the stored documents
   ```
3. React app (third terminal):
   ```bash
   cd "Week 03/03-persistent-memory/client"
   npm install
   npm run dev        # http://localhost:5303
   ```

## API

| Method and path | Success | Notes |
| --- | --- | --- |
| `POST /api/tutor/chat` | `200 { conversationId, response }` | Same contract as Assignments 01–02 |
| `GET /api/conversations` | `200 [{ id, title, updatedAt }]` | Most recently updated first |
| `GET /api/conversations/:id/messages` | `200 { conversationId, messages: [{ role, content }] }` | Oldest first; `404` if unknown |
| `DELETE /api/tutor/conversations/:id` | `204` | Removes the conversation and its messages |

| Code | When |
| --- | --- |
| `400` | Invalid id or empty prompt |
| `404` | Unknown conversation (read route) |
| `502` | AI failed or empty answer — nothing written |
| `500` | Database read or write failed |

## How history becomes model input

1. `Message.find({ conversationId }).sort({ createdAt: 1, _id: 1 }).select({ role: 1, content: 1 }).lean()`
2. Map each document to `{ role, content }`.
3. Send `[system prompt, ...history, current question]` to the model.

Saved data alone gives the model no memory. It "remembers" only because step 3 puts the history into the request.

## Architecture

```mermaid
flowchart LR
  C[Client] --> P[POST /api/tutor/chat]
  P -->|async read| DB[(Message)]
  P --> AI[Gemini]
  AI -->|answer| W1[upsert Conversation]
  W1 --> W2[insert 2 Messages]
  W2 --> R[200]
  L[GET /api/conversations] --> DB2[(Conversation)]
```

```
server/
├── models/              Conversation (_id = conversation id), Message (+ compound index)
├── services/history/    mongo.js (get, saveTurn, clear, list, exists)
├── services/            tutor.service.js (DatabaseError → 500, ProviderError → 502)
├── controllers/tutor.js chat, delete, list, messages
└── scripts/             send-test-requests.js, show-db.js
client/src/               Chat.jsx + chatState.js (with saved-chat loading)
```

## Data models

| Conversation | Type | Notes |
| --- | --- | --- |
| `_id` | string | The conversation id from the client |
| `title` | string | First prompt, cut to 100 characters, set once |
| `createdAt`, `updatedAt` | Date | `updatedAt` changes on every successful turn |

| Message | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Tie-breaker for equal timestamps |
| `conversationId` | string | Refers to Conversation `_id` (not an enforced foreign key) |
| `role` | user / assistant | |
| `content` | string | |
| `createdAt`, `updatedAt` | Date | |

Index: `{ conversationId: 1, createdAt: 1, _id: 1 }`.

## Known limits

| Limit | What it means |
| --- | --- |
| Not atomic | The conversation upsert and the message insert are two writes. If the second fails, a conversation can exist with fewer messages; the API returns 500 so the user can retry |
| IDs are not ownership | Anyone who knows an id can read that conversation. Local, single-user, synthetic data only |
| Concurrent turns | Two requests for the same id at once may both read the same history |
| Growing context | All history is sent every time; long chats grow without limit (no trimming or summaries yet) |

## Quality and tests

`npm test` runs **10 server tests** (in-memory MongoDB, fake AI) and **8 client tests**.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Fresh id, first turn | 1 conversation, 2 messages | tests + `npm run requests` + `npm run db` |
| Second turn, same id | Same metadata, 4 messages | tests + `npm run requests` |
| Restart backend, reuse id | Stored history informs the answer | tests + live restart |
| Different id | No messages from the first conversation | tests + `npm run requests` |
| List conversations | Right titles, latest first | tests + `npm run requests` |
| Read existing / unknown | Ordered messages / 404 | tests + `npm run requests` |
| Provider failure | No new turn written | tests |
| Database unavailable | Controlled 500 | tests |

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-16 | MongoDB history, history API, reload after refresh |

## License

MIT — see [LICENSE](../../LICENSE). Test conversations are synthetic.
