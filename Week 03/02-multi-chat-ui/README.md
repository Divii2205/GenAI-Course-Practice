<p align="center">
  <img src="docs/banner.svg" alt="Multi-Conversation Chat UI banner" width="100%" />
</p>

<h1 align="center">Multi-Conversation Chat UI</h1>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/LangChain-Gemini-1C3C3C" alt="LangChain Gemini" />
  <img src="https://img.shields.io/badge/tests-22%20passing-brightgreen" alt="22 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Separate chats for separate topics. Each chat has its own id, so the tutor never mixes them up.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | Week 3 · 02 — Multi-Conversation AI Chat UI (Medium) |
| Builds on | Week 3 · 01 (a copy of its Map-based server is in `server/`) |
| Endpoint used | `POST /api/tutor/chat` with `{ conversationId, prompt }` |
| Storage | Browser memory (chat list) + server RAM (history). Nothing is saved to disk |
| Ports | API `8202` · React app `5302` |
| Status | Complete, including the bonus |

## Features

- **New Chat** — creates an id with `crypto.randomUUID()` in the click handler. The first chat's id comes from a lazy `useState` initializer. Ids are never made per request.
- **Chat list** — each chat has its own title (from the first question) and transcript. Switching chats restores the right one.
- **Right id, right chat** — every request sends the selected id. The id is captured before waiting, so a reply always lands in the chat that asked.
- **No mix-ups while waiting** — sending, New Chat and switching are disabled until the reply arrives.
- **Honest errors** — a failed request shows an error and marks the question "not sent". No fake reply is shown.
- **Bonus** — delete a chat: removes it from the page and clears its server memory with `DELETE /api/tutor/conversations/:id`.

## Screenshots

See the gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Back in chat A: transcript restored | ![Switch back to A](docs/screenshots/ui-05-switch-back-to-a.png) |
| Ids sent with each request | ![Request ids](docs/screenshots/ui-10-request-ids.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

1. In the repo's top folder, copy `.env.example` to `.env` and fill in `GEMINI_API_KEY` and `GEMINI_MODEL`.
2. API:
   ```bash
   cd "Week 03/02-multi-chat-ui/server"
   npm install
   npm start          # http://localhost:8202
   ```
3. React app (second terminal):
   ```bash
   cd "Week 03/02-multi-chat-ui/client"
   npm install
   npm run dev        # http://localhost:5302
   ```

## Scripts

| Folder | Command | What it does |
| --- | --- | --- |
| server | `npm start` / `npm test` | API (Map memory) / 15 offline tests |
| client | `npm run dev` | React app |
| client | `npm test` | 7 tests for the chat state functions |

## API

The React app calls the Map-based server in `server/` (a copy of Week 3 · 01).

| Method and path | Body | Success |
| --- | --- | --- |
| `POST /api/tutor/chat` | `{ "conversationId": "<UUID>", "prompt": "…" }` | `200 { "conversationId": "<same UUID>", "response": "…" }` |
| `DELETE /api/tutor/conversations/:id` | — | `204` (used by the Delete chat button) |

| Code | When | What the UI does |
| --- | --- | --- |
| `400` | Invalid id or empty prompt | Shows the error; the question is marked "not sent" |
| `502` | The AI failed or returned nothing | Shows the error; no assistant reply is added |

## Three kinds of "memory"

| Where | What it holds | Lost when |
| --- | --- | --- |
| UI state (React) | The chat list and transcripts you see | You refresh the page |
| Server RAM (Map) | Each id's message history | The server restarts |
| Model input | Only what the server sends for **this** request: system prompt + this id's history + the question | After every request |

The browser transcript is only for display. What the tutor "remembers" is decided by the server, per id.

## Architecture

```mermaid
flowchart LR
  N[New Chat] -->|randomUUID| S[(React state: chats by id)]
  U[Send] -->|capture originId| R[POST /api/tutor/chat]
  R --> M[(Server Map: history by id)]
  R -->|reply| A[addReply to originId]
  A --> S
```

```
client/src/
├── Chat.jsx                 layout, New Chat, list, send, delete
└── services/chatState.js    plain functions: addChat, selectChat, addUserMessage, addReply, markFailed, deleteChat
server/                       copy of Week 3 · 01 (Map stage)
```

## Data model (browser)

```
{ activeId, order: [id, ...], chats: { [id]: { id, title, error, messages: [{ key, role, text, status }] } } }
```

`status` is `pending`, `sent` or `failed`.

## Quality and tests

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| New chat A, two messages | Same UUID in both requests | browser screenshots (Network) |
| New chat B | New id, blank transcript | tests + browser |
| Question in B about A | No A history sent | server tests + browser |
| Switch back to A | A restored; follow-ups use A's id | tests + browser |
| Switch during loading | Blocked; reply still goes to its own chat | tests + browser |
| Backend returns 502 | Error shown, no fake reply | tests + browser |
| Refresh page | List disappears; no persistence claimed | browser |

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-16 | Multi-chat UI with safe reply routing and delete |

## License

MIT — see [LICENSE](../../LICENSE).
