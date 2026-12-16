<p align="center">
  <img src="docs/banner.svg" alt="AI University Helpdesk banner" width="100%" />
</p>

<h1 align="center">AI University Helpdesk</h1>

<p align="center">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/LangChain-agent-1C3C3C" alt="LangChain agent" />
  <img src="https://img.shields.io/badge/tool-Zod%20validated-3E67B1" alt="Zod" />
  <img src="https://img.shields.io/badge/tests-20%20passing-brightgreen" alt="20 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Answers student questions about deadlines, attendance and rules, using the university's own data instead of guessing.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | 04 — AI University Helpdesk Agent (Medium) |
| Endpoint | `POST /helpdesk/chat` |
| AI model | Google Gemini, through LangChain `ChatGoogle` |
| Agent | LangChain `createAgent` (an AI that can decide to call tools) |
| Tools | One custom tool: `get_university_information` |
| Web search | None — facts come only from the tool |
| Default port | `3004` |
| Status | Complete |

## Features

- **Model fallback** — if a Gemini model is busy or its free daily quota is used up, the next model in your list answers. Real errors are never hidden.
- **One custom tool** — `get_university_information` looks up a topic in the university data.
- **Understands rewording** — "Can I enter the library at 9 PM?" and "When does the library close?" both find `library`.
- **Several topics at once** — "When are exams and fees due?" makes one tool call per topic.
- **No made-up rules** — unknown topics (like the hostel Wi-Fi password) are reported as unavailable.
- **Careful wording** — it never guarantees a scholarship and never invents penalties.
- **Tool log** — every tool call is printed in the server terminal.

## Screenshots

From a live run with real keys (2 December 2026). See the full gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Example response: Can i enter the library at 9 pm | ![Can i enter the library at 9 pm](docs/screenshots/01-can-i-enter-the-library-at-9-pm.png) |
| Server log with real tool calls | ![Server log](docs/screenshots/server-log.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

You need **Node.js 20 or newer** and a **Gemini API key**. No Tavily key is needed.

1. Install packages:
   ```bash
   npm install
   ```
2. Add your keys **once** in the shared settings file in the repo's top folder (two levels up).
   All six projects read it:
   ```bash
   cd ../..
   cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
   cd "Week 01/04-university-helpdesk"
   ```
3. Open the top folder's `.env` and fill in the values:

   | Name | What to put |
   | --- | --- |
   | `GEMINI_API_KEY` | Your Gemini key |
   | `GEMINI_MODEL` | Model name, for example `gemini-3.8-flash` |
   | `GEMINI_FALLBACK_MODELS` | Optional. Backup models, separated by commas, used when the main model is busy or out of free quota |

   This project runs on port `3004`. To change it, or to use different keys for this project only,
   copy this folder's `.env.example` to `.env` and edit it. Values there take priority.

4. Start the server:
   ```bash
   npm start
   ```

## Scripts

| Command | What it does | Needs a key? |
| --- | --- | --- |
| `npm start` | Starts the API | Yes |
| `npm run dev` | Starts the API and restarts on file changes | Yes |
| `npm test` | Runs the offline tests | No |
| `npm run demo:tool` | Shows the lookup and the tool working, without AI | No |
| `npm run requests` | Sends all acceptance-test questions to the running server | Yes |

## API

### `POST /helpdesk/chat`

| Field | Type | Rules |
| --- | --- | --- |
| `prompt` | text | Required, not empty, up to 1000 characters |

Request:
```json
{ "prompt": "What happens if my attendance is 70%?" }
```

Success (`200`):
```json
{ "response": "The university requires at least 75% attendance. Your attendance of 70% is below the threshold. Contact academic administration for guidance." }
```

Errors:

| Code | When |
| --- | --- |
| `400` | `prompt` is missing, empty or not text, or the JSON is broken |
| `502` | The AI failed, did not finish, or gave an empty answer |

## Architecture

```mermaid
flowchart LR
  U[Client] -->|POST /helpdesk/chat| A[Express app]
  A --> V{Valid prompt?}
  V -- no --> E[400 error]
  V -- yes --> G[LangChain agent + Gemini]
  G <-->|one call per topic| T[get_university_information]
  T --> D[(University data)]
  G -->|final text only| U
```

How a request flows:

1. Express checks the prompt. Bad input gets a `400`.
2. The agent knows the topic **names** only, not the rules. So it must call the tool to learn the facts.
3. The tool runs on our server and returns the matching rule, or "not found".
4. The agent writes the answer from those facts. Only the final text is sent back.

Changing `src/data.js` changes the answers straight away. The AI does not need retraining.

### Project structure

```
04-university-helpdesk/
├── src/
│   ├── config.js            reads the key and model name from .env
│   ├── data.js              university information (fictional)
│   ├── lookup.js            plain JavaScript lookup with a not-found result
│   ├── tools.js             the custom tool: name, description, Zod schema, log
│   ├── agent.js             Gemini model, agent and its rules
│   ├── helpdesk-service.js  runs the agent and returns the final text
│   ├── agent-utils.js       helpers for reading the agent's messages
│   ├── validation.js        checks the request body
│   ├── app.js               Express routes and error handling
│   └── server.js            starts the server
├── scripts/                 demo-tool.js, send-test-requests.js
├── test/                    offline tests
└── docs/                    banner, test results, screenshots
```

## Data models

**University information**

| Topic | Information |
| --- | --- |
| attendance | Students must maintain a minimum attendance of 75%. |
| examination | End-term examinations begin on December 15. |
| fees | The semester fee payment deadline is December 5. |
| library | The library is open from 8 AM to 10 PM. |
| assignments | Late submissions carry a penalty of 10% per day. |
| scholarship | Students with a CGPA above 9 are eligible to apply for a merit scholarship. |

**Tool: `get_university_information`**

| Input | Rules | Output |
| --- | --- | --- |
| `topic` | Text, 1–100 characters (checked by Zod, a library that checks input shapes) | `{ found: true, topic, information }` or `{ found: false, requestedTopic, message, availableTopics }` |

The lookup ignores letter case and extra spaces. It also accepts common variations such as `exams`, `fee` or `late submission`.

Note: the JavaScript name is `universityInformationTool`. The AI only sees the tool name `get_university_information`.

## Quality and tests

`npm test` runs **20 offline tests**. They cover the lookup, Zod checks, the real agent loop (driven by a scripted model) and the HTTP responses.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Can I enter the library at 9 PM? | Yes, within 8 AM–10 PM | `npm run requests` |
| When must I pay fees? | December 5 | `npm run requests` |
| Is 70% attendance enough? | Below the required 75% | `npm run requests` |
| When are exams and fees due? | Both topics looked up | tests + `npm run requests` |
| What is the hostel Wi-Fi password? | Not available | tests + `npm run requests` |
| Am I guaranteed a scholarship with 9.2 CGPA? | Eligible to apply, not guaranteed | `npm run requests` |
| Empty prompt | HTTP 400 | tests + `npm run requests` |

Requirement checklist:

- [x] One custom tool with a clear name, description and Zod schema
- [x] Tool registered with an agent; the AI picks it automatically
- [x] Reworded and multi-topic questions supported
- [x] Missing information handled without inventing rules
- [x] Real tool calls logged
- [x] No Tavily; facts only from the custom tool

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-01 | First complete version |

## License

MIT — see [LICENSE](../../LICENSE). University data is fictional.
