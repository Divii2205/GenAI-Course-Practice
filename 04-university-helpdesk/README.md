# Assignment 04 — AI University Helpdesk Agent

An Express backend with a LangChain agent that answers questions about deadlines, attendance and
academic policies by calling **one custom tool**, `get_university_information`, instead of guessing.
No web search is used — university facts come only from the tool.

## Setup

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Model identifier, e.g. `gemini-2.5-flash` |
| `PORT` | Optional, defaults to `3004` |

## Run

```bash
npm run demo:tool  # lookup + tool.invoke() demo, no LLM or key needed
npm start          # http://localhost:3004 — every tool execution is logged here
npm run requests   # (second terminal) sends all acceptance-test prompts
npm test           # offline tests (scripted model drives the real agent loop)
```

## Endpoint

### `POST /helpdesk/chat`

| Field | Type | Rules |
| --- | --- | --- |
| `prompt` | string | Required, non-blank, max 1000 chars |

```json
{ "prompt": "What happens if my attendance is 70%?" }
```

**200:**
```json
{ "response": "The university requires at least 75% attendance. Your attendance of 70% is below the threshold. Contact academic administration for guidance." }
```

| Status | When |
| --- | --- |
| 400 | Missing / blank / non-string `prompt`, malformed JSON |
| 502 | Model failure, agent did not finish, or empty answer (generic message; details logged only) |

## Tool contract

| Name | Input | Output |
| --- | --- | --- |
| `get_university_information` | `{ topic: string }` (Zod: trimmed, 1–100 chars) | `{ found: true, topic, information }` or `{ found: false, requestedTopic, message, availableTopics }` |

```
src/
  data.js              fictional starter data (separate from prompts and user input)
  lookup.js            plain JavaScript lookup: case/space normalisation, small alias map, not-found result
  tools.js             tool() wrapper: LLM-facing name, description, Zod schema, execution logging
  agent.js             ChatGoogle (temperature 0) + createAgent + system prompt
  helpdesk-service.js  agent.invoke, trace logging, final-text extraction
  agent-utils.js       final message extraction and tool-activity trace
  validation.js / app.js / server.js
```

- **JavaScript name vs tool name:** the variable is `universityInformationTool`; the model only sees
  `get_university_information`, its description and the Zod schema. LangChain runs the callback on
  the server when the model requests it.
- **Policies are not in the prompt:** the system prompt lists only topic *names*, so the agent must
  call the tool. Changing `data.js` changes answers immediately — no retraining.
- **Semantic selection:** the model maps paraphrases to topics ("Can I enter at 9 PM?" and "When does
  the library close?" → `library`). Multi-topic questions produce one call per topic.
- **No invented policy:** unknown topics return `found: false` and the agent says the information is
  unavailable. The prompt forbids inventing consequences (e.g. of low attendance) and guaranteeing a
  scholarship — meeting the CGPA criterion means *eligible to apply*.

Example server log:
```
[tool] get_university_information topic="examination" -> found "examination"
[tool] get_university_information topic="fees" -> found "fees"
[helpdesk] 2 tool call(s): get_university_information({"topic":"examination"}) -> success, get_university_information({"topic":"fees"}) -> success
```

## Acceptance tests

| Prompt | Expected behaviour | Covered by |
| --- | --- | --- |
| Can I enter the library at 9 PM? | Yes, within 8 AM–10 PM | `npm run requests` |
| When must I pay fees? | December 5 | `npm run requests` |
| Is 70% attendance enough? | Below the required 75% | `npm run requests` |
| When are exams and fees due? | Both topics retrieved | `npm run requests`, `npm test` |
| What is the hostel Wi-Fi password? | Information unavailable | `npm run requests`, `npm test` |
| Am I guaranteed a scholarship with 9.2 CGPA? | Eligible to apply, not guaranteed | `npm run requests` |
| Empty prompt | HTTP 400 | `npm run requests`, `npm test` |

## Requirement checklist

- [x] One custom tool with a clear name, description and Zod schema
- [x] Tool registered with an agent; automatic tool selection
- [x] Paraphrases and multi-topic questions supported
- [x] Missing information handled without inventing policies
- [x] Actual tool executions logged
- [x] No Tavily; facts only from the custom tool
