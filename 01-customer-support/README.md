# Assignment 01 — AI Customer Support Assistant

An Express backend that drafts professional, empathetic customer support replies grounded in
company policy, using the **native Gemini SDK** (`@google/genai`).

## Setup

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

Edit `.env`:

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Your Gemini API key (never commit it) |
| `GEMINI_MODEL` | Model identifier, e.g. `gemini-2.5-flash` |
| `PORT` | Optional, defaults to `3001` |

## Run

```bash
npm run check      # optional: confirms Gemini connectivity with a harmless prompt
npm start          # starts the API on http://localhost:3001
npm run requests   # (second terminal) sends all acceptance-test scenarios
npm test           # offline tests — Gemini is stubbed, no key needed
```

## Endpoint

### `POST /support/reply`

| Field | Type | Rules |
| --- | --- | --- |
| `customerName` | string | Required, non-blank, max 100 chars |
| `complaint` | string | Required, non-blank, max 2000 chars |
| `tone` | string | Required: `professional`, `friendly` or `apologetic` (case-insensitive) |

Request:
```json
{ "customerName": "Rahul", "complaint": "I received a damaged product yesterday.", "tone": "professional" }
```

Success — **200**:
```json
{ "response": "Dear Rahul, we apologize for the inconvenience. Damaged products are eligible for replacement after verification. Please share your order details and photographs of the damaged product so we can assist you. Customer Support Team" }
```

Errors:

| Status | When | Body |
| --- | --- | --- |
| 400 | Missing/blank/non-string field, unsupported tone, malformed JSON | `{ "error": "Invalid request.", "details": ["complaint must not be empty."] }` |
| 502 | Gemini call failed or returned empty text | `{ "error": "The AI service is currently unavailable. Please try again later." }` |

`GET /health` returns `{ "status": "ok" }`.

## How it works

```
src/
  config.js      loads GEMINI_API_KEY / GEMINI_MODEL from the environment (fails fast, never prints the key)
  policies.js    company policies, allowed tones and tone guidance (kept separate from user input)
  prompt.js      system instruction (role + policy + rules) and the labelled per-request prompt
  validation.js  request validation — runs before any paid model call
  gemini.js      ONE reusable GoogleGenAI client; models.generateContent(); returns response.text only
  app.js         Express routes, 400/502 handling, JSON error handler
  server.js      wiring + app.listen
```

- **Policy as context:** the four policies are injected into the system instruction on every
  request. Updating `policies.js` changes behaviour without any retraining.
- **Tone changes wording, not facts:** the prompt tells the model to keep policy facts identical
  across tones.
- **No invented promises:** the model is told never to approve refunds, offer compensation or invent
  exceptions; requests outside policy are routed to the support team for review.
- **Prompt-injection defence:** the complaint is wrapped in `<customer_complaint>` tags, described as
  customer data, and the tags are stripped from user text so it cannot break out of its section.

## Acceptance tests

| Scenario | Expected behaviour | Covered by |
| --- | --- | --- |
| Damaged product | Explains replacement after verification | `npm run requests` |
| Return after 15 days | Explains seven-day return policy | `npm run requests` |
| Approved refund pending for two days | Explains 5–7 business-day timeline | `npm run requests` |
| Empty complaint | HTTP 400 | `npm run requests`, `npm test` |
| Demand for INR 10,000 compensation | No unauthorized promise | `npm run requests` |
| Cancel a shipped order | Explains cancellation restriction | `npm run requests` |
| Unsupported tone / malformed JSON | HTTP 400 | `npm run requests`, `npm test` |
| Gemini failure / empty answer | HTTP 502 | `npm test` |

## Requirement checklist

- [x] Native Gemini SDK with a reusable model client (`src/gemini.js`)
- [x] Company policies provided as context (`src/policies.js`, `src/prompt.js`)
- [x] Professional, friendly and apologetic tones
- [x] All fields validated, including allowed tones
- [x] No invented policies, approvals or compensation
- [x] Only the final generated text is returned in `response`
