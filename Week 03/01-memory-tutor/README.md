<p align="center">
  <img src="docs/banner.svg" alt="Memory-Enabled Coding Tutor banner" width="100%" />
</p>

<h1 align="center">Memory-Enabled Coding Tutor</h1>

<p align="center">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/LangChain-Gemini-1C3C3C" alt="LangChain Gemini" />
  <img src="https://img.shields.io/badge/tests-15%20passing-brightgreen" alt="15 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">A coding tutor that understands follow-up questions, because the app sends it the earlier messages of the same conversation.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | Week 3 · 01 — Memory-Enabled Coding Tutor (Easy–Medium) |
| Endpoints | `POST /api/tutor/chat`, `DELETE /api/tutor/conversations/:id` |
| AI model | Google Gemini through LangChain `ChatGoogle`, with backup models |
| Memory | In server RAM (a JavaScript `Map`). No database |
| Port | `8201` |
| Status | Complete, including the bonus |

## Why memory is the app's job

An LLM is **stateless**: it only knows what is in the request. "Explain the previous example again" only works if the app sends the previous messages too. This project builds that in three stages:

| Stage | Start with | What the model receives | Problem |
| --- | --- | --- | --- |
| 1. Stateless | `npm run start:stateless` | system prompt + current question | Follow-ups fail |
| 2. One global array | `npm run start:array` | system prompt + **everyone's** messages + current question | Chat B sees chat A's private messages; clearing one clears all |
| 3. Map by conversation id | `npm start` | system prompt + **this conversation's** messages + current question | Final version |

`npm run trace` runs the same three questions through each stage and prints exactly what the model receives.

## Features

- **Chronological input** — system prompt, then this conversation's user/assistant messages, then the current question exactly once.
- **Save only on success** — both messages are stored only after a non-empty answer. A failed call leaves history unchanged.
- **Isolation** — each conversation id has its own history; clearing one does not touch the others.
- **Validation** — ids must be 1–100 letters, digits, `-` or `_`. Bad input gets **400**; AI failures get **502**.
- **Bonus** — unit tests for the memory service with Node's own test runner (no extra packages).

## Screenshots

See the gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Array stage: chat B wrongly sees chat A's message | ![Array stage trace](docs/screenshots/trace-02-stage-array.png) |
| Map stage: chats stay separate | ![Map stage trace](docs/screenshots/trace-03-stage-map.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

You need **Node.js 20+** and a **Gemini API key** (no database).

1. In the repo's top folder, copy `.env.example` to `.env` and fill in `GEMINI_API_KEY` and `GEMINI_MODEL`.
2. Run:
   ```bash
   cd "Week 03/01-memory-tutor/server"
   npm install
   npm start              # Map stage, http://localhost:8201
   npm run requests       # second terminal: acceptance scenarios
   npm run trace          # model input at each stage (about 9 AI calls)
   npm run trace -- --fake   # the same, with a stand-in model (no AI)
   ```

## Scripts

| Command | What it does | Needs a key? |
| --- | --- | --- |
| `npm start` / `start:stateless` / `start:array` | Starts the API in a stage | Yes |
| `npm test` | 15 offline tests | No |
| `npm run requests` | Runs the acceptance scenarios against the running API | Yes |
| `npm run trace` | Prints the model input for each stage | Yes (or `-- --fake`) |

## API

`POST /api/tutor/chat`

```json
{ "conversationId": "chat-1", "prompt": "I am a beginner learning closures. Explain with a small example." }
```

`200` → `{ "conversationId": "chat-1", "response": "…" }`

`DELETE /api/tutor/conversations/:id` → `204`. The next message with that id starts with empty history.

| Code | When |
| --- | --- |
| `400` | Missing or invalid id, empty or too-long prompt, broken JSON |
| `502` | The AI failed or returned an empty answer (history unchanged) |

## Architecture

```mermaid
flowchart LR
  C[Client] -->|id + prompt| V{valid?}
  V -- no --> E[400]
  V -- yes --> H[history.get id]
  H --> M[system + history + prompt]
  M --> AI[Gemini]
  AI -- answer --> S[history.saveTurn]
  S --> R[200 response]
  AI -. fails .-> F[502, nothing saved]
```

```
server/
├── services/history/   stateless.js, array.js, map.js, index.js (pick a stage)
├── services/           tutor.service.js (builds the input, saves on success), llm.service.js, models.js
├── controllers/        tutor.js (validation, 400/502, clear)
├── prompts/            tutor.prompt.js
└── scripts/ · test/
```

## Data model

In memory only: `Map<conversationId, Array<{ role: "user" | "assistant", content: string }>>`.

## Known limits

| Limit | What it means |
| --- | --- |
| RAM lifetime | All history disappears when the server restarts (Week 3 · 03 fixes this with MongoDB) |
| IDs are not logins | Anyone who knows an id can read and continue that chat. This is a local, single-user classroom app |
| Concurrent turns | Two requests for the same id at once can both read the old history; their turns are stored in finish order |
| Growing context | History grows with every turn and is never trimmed, so long chats get slower and costlier |

## Quality and tests

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Chat A: JavaScript, then ask | Recalls JavaScript | tests + `npm run requests` |
| Chat B: Python, then ask | Python, not A's info | tests + `npm run requests` |
| Simplify the previous example | Uses the previous answer | tests + `npm run requests` |
| Clear chat A | A starts empty | tests + `npm run requests` |
| Chat B after clearing A | B unaffected | tests + `npm run requests` |
| Restart backend | Map history gone | tests + live restart |
| Missing id / empty prompt | 400 | tests + `npm run requests` |
| Model failure | History unchanged | tests + live run with a wrong key |

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-16 | Three stages, Map memory, clear endpoint, trace, unit tests |

## License

MIT — see [LICENSE](../../LICENSE). Test conversations are synthetic.
