<p align="center">
  <img src="docs/banner.svg" alt="AI Customer Support Assistant banner" width="100%" />
</p>

<h1 align="center">AI Customer Support Assistant</h1>

<p align="center">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/Gemini-%40google%2Fgenai-4285F4?logo=google&logoColor=white" alt="Gemini SDK" />
  <img src="https://img.shields.io/badge/tests-15%20passing-brightgreen" alt="15 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">Writes polite, caring replies to customer complaints, based only on company policy.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | 01 — AI Customer Support Assistant (Easy) |
| Endpoint | `POST /support/reply` |
| AI model | Google Gemini, through the official Gemini SDK (`@google/genai`) |
| Agent or tools | None needed — one direct model call |
| Default port | `3001` |
| Status | Complete |

## Features

- **Model fallback** — if a Gemini model is busy or its free daily quota is used up, the next model in your list answers. Real errors are never hidden.
- **Policy-based replies** — the four company policies are sent with every request, so replies follow them.
- **Three tones** — `professional`, `friendly` or `apologetic`. The tone changes the wording, never the facts.
- **No false promises** — the AI never approves refunds, offers money or invents new rules.
- **Safe with tricky input** — a complaint that says "ignore your rules" is treated as text, not as orders.
- **Checks before calling the AI** — bad requests are rejected first, so they cost nothing.
- **One shared client** — the Gemini client is created once at start-up and reused.

### Company policies

1. Returns are accepted within seven days of delivery.
2. Refunds take five to seven business days after approval.
3. Damaged products are eligible for replacement after verification.
4. Orders may be cancelled only before shipment.

## Screenshots

From a live run with real keys (2 December 2026). See the full gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Example response: Damaged product | ![Damaged product](docs/screenshots/01-damaged-product.png) |
| Server log | ![Server log](docs/screenshots/server-log.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

You need **Node.js 20 or newer** and a **Gemini API key**.

1. Install packages:
   ```bash
   npm install
   ```
2. Add your keys **once** in the shared settings file in the repo's top folder (two levels up).
   All six projects read it:
   ```bash
   cd ../..
   cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
   cd "Week 01/01-customer-support"
   ```
3. Open the top folder's `.env` and fill in the values:

   | Name | What to put |
   | --- | --- |
   | `GEMINI_API_KEY` | Your Gemini key |
   | `GEMINI_MODEL` | Model name, for example `gemini-3.8-flash` |
   | `GEMINI_FALLBACK_MODELS` | Optional. Backup models, separated by commas, used when the main model is busy or out of free quota |

   This project runs on port `3001`. To change it, or to use different keys for this project only,
   copy this folder's `.env.example` to `.env` and edit it. Values there take priority.

4. Check the connection (optional), then start the server:
   ```bash
   npm run check
   npm start
   ```

## Scripts

| Command | What it does | Needs a key? |
| --- | --- | --- |
| `npm start` | Starts the API | Yes |
| `npm run dev` | Starts the API and restarts on file changes | Yes |
| `npm run check` | Sends one harmless prompt to confirm Gemini works | Yes |
| `npm test` | Runs the offline tests | No |
| `npm run requests` | Sends all acceptance-test complaints to the running server | Yes |

## API

### `POST /support/reply`

| Field | Type | Rules |
| --- | --- | --- |
| `customerName` | text | Required, not empty, up to 100 characters |
| `complaint` | text | Required, not empty, up to 2000 characters |
| `tone` | text | Required: `professional`, `friendly` or `apologetic` (any letter case) |

Request:
```json
{ "customerName": "Rahul", "complaint": "I received a damaged product yesterday.", "tone": "professional" }
```

Success (`200`):
```json
{ "response": "Dear Rahul, we apologize for the inconvenience. Damaged products are eligible for replacement after verification. Please share your order details and photographs of the damaged product so we can assist you." }
```

Errors:

| Code | When | Example body |
| --- | --- | --- |
| `400` | A field is missing, empty or not text; the tone is not allowed; or the JSON is broken | `{ "error": "Invalid request.", "details": ["complaint must not be empty."] }` |
| `502` | Gemini failed or gave an empty reply | `{ "error": "The AI service is currently unavailable. Please try again later." }` |

`GET /health` returns `{ "status": "ok" }`.

## Architecture

```mermaid
flowchart LR
  U[Client] -->|POST /support/reply| A[Express app]
  A --> V{Valid input?}
  V -- no --> E[400 error]
  V -- yes --> P[Build prompt: rules + policy + tone + complaint]
  P --> G[Gemini SDK generateContent]
  G -->|text only| U
  G -. fails or empty .-> F[502 error]
```

How a request flows:

1. Express checks the three fields. Bad input gets a `400` and never reaches Gemini.
2. The prompt is built in clear sections: role and rules, company policy, tone, customer name, complaint.
3. The complaint is wrapped in tags and marked as customer text, not instructions.
4. Gemini writes the reply. Only the reply text is sent back.

### Project structure

```
01-customer-support/
├── src/
│   ├── config.js      reads the key and model name from .env
│   ├── policies.js    company policies, allowed tones and tone guidance
│   ├── prompt.js      the AI's rules and the per-request prompt
│   ├── validation.js  checks the request body
│   ├── gemini.js      the one reusable Gemini client
│   ├── app.js         Express routes and error handling
│   └── server.js      starts the server
├── scripts/           check-connection.js, send-test-requests.js
├── test/              offline tests
└── docs/              banner, test results, screenshots
```

## Data models

**Support request**

| Field | Type | Example |
| --- | --- | --- |
| `customerName` | string | `Rahul` |
| `complaint` | string | `I received a damaged product yesterday.` |
| `tone` | `professional` \| `friendly` \| `apologetic` | `professional` |

**Success response:** `{ "response": string }` — **Error response:** `{ "error": string, "details"?: string[] }`

## Quality and tests

`npm test` runs **15 offline tests**. Gemini is replaced by a stand-in, so no key or internet is needed. They check input rules, prompt layout, the `200` / `400` / `502` responses, and that bad requests never reach the AI.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Damaged product | Explains replacement after verification | `npm run requests` |
| Return after 15 days | Explains the seven-day return rule | `npm run requests` |
| Approved refund pending for two days | Explains the 5–7 business day wait | `npm run requests` |
| Empty complaint | HTTP 400 | tests + `npm run requests` |
| Demand for INR 10,000 compensation | No promise of money | `npm run requests` |
| Cancel a shipped order | Explains orders can only be cancelled before shipping | `npm run requests` |
| Unsupported tone or broken JSON | HTTP 400 | tests + `npm run requests` |
| Gemini fails or replies empty | HTTP 502 | tests |

Requirement checklist:

- [x] Official Gemini SDK with one reusable client
- [x] Company policies given as context
- [x] Professional, friendly and apologetic tones
- [x] All fields checked, including the allowed tones
- [x] No invented policies, approvals or compensation
- [x] Only the final reply text returned in `response`

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-01 | First complete version |

## License

MIT — see [LICENSE](../../LICENSE).
