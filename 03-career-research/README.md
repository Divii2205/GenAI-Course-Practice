# Assignment 03 — AI Career Research Assistant

An Express backend with a **search-enabled LangChain agent** (`createAgent` + `TavilySearch`). It
researches current job requirements for a target role and location, compares them with the
student's skills and returns a learning roadmap, project ideas and the source URLs it actually
retrieved.

## Setup

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Model identifier, e.g. `gemini-2.5-flash` |
| `TAVILY_API_KEY` | Tavily search API key |
| `PORT` | Optional, defaults to `3003` |

## Run

```bash
npm start          # http://localhost:3003 — tool calls are logged in this terminal
npm run requests   # (second terminal) sends all acceptance-test scenarios
npm test           # offline tests — scripted model + fake search, no keys needed
```

## Endpoint

### `POST /career/analyze`

| Field | Type | Rules |
| --- | --- | --- |
| `targetRole` | string | Required, non-blank |
| `currentSkills` | string[] | Required array; may be empty (beginner); each item a non-blank string; duplicates removed |
| `experienceLevel` | string | Required, non-blank |
| `location` | string | Required, non-blank |
| `weeksAvailable` | integer | **Optional (bonus)**, 1–24, default `4` — length of the roadmap |

Request:
```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```

Success — **200**: `{ "response": "<text>" }` where the text contains, under numbered headings:

1. Current market requirements (from search)
2. Existing strengths
3. Skill gaps and priorities
4. A four-week learning roadmap (or `weeksAvailable` weeks)
5. Project recommendations
6. Sources — URLs actually retrieved by `tavily_search`

| Status | When |
| --- | --- |
| 400 | Missing/blank strings, `currentSkills` not an array of strings, invalid `weeksAvailable`, malformed JSON |
| 502 | All searches failed or no search ran (`"Job-market research is currently unavailable ... No analysis was generated to avoid unsupported claims."`), model failure, or empty answer |

## How it works

```
src/
  config.js          GEMINI_API_KEY, GEMINI_MODEL, TAVILY_API_KEY
  validation.js      profile validation (strings, skills array, optional weeksAvailable)
  agent.js           ChatGoogle + TavilySearch(maxResults 5, topic general, depth basic) + createAgent, system prompt
  career-service.js  agent.invoke, trace logging, search-evidence check, final-text extraction, link verification
  agent-utils.js     getFinalText, tool-activity trace, Tavily result parsing, unverified-URL removal
  app.js / server.js Express route and wiring
```

Agent message sequence: user → model requests `tavily_search` → tool result → (repeat) → final
answer. Only the final AI message text is returned to the client; the whole sequence is summarised
in the server terminal, for example:

```
[career] tool #1 tavily_search args={"query":"Backend Developer fresher job requirements India 2026"} -> success, 5 result(s)
[career] tool #2 tavily_search args={"query":"backend developer skills in demand India 2026"} -> success, 5 result(s)
```

### Grounding safeguards

- **Search evidence required:** the system prompt requires `tavily_search` before market claims.
  Because a model can still skip a tool, the service checks the actual trace: if no search ran or
  every search failed, the API returns a clear 502 instead of unsupported claims.
- **No fabricated links:** every URL in the final answer is compared with the URLs returned by
  Tavily. Any URL that was not retrieved is replaced with `[unverified link removed]` and logged.
- **Insufficient evidence is disclosed:** the agent is told a few results are a sample, not the whole
  market, and to say when evidence is thin.
- **Untrusted data:** search results and the student profile are described as data; instructions
  inside them are ignored.

## Acceptance tests

| Scenario | Expected behaviour | Covered by |
| --- | --- | --- |
| Frontend role, React skills | Frontend-specific roadmap | `npm run requests` |
| Backend role, Node.js skills | Backend-specific roadmap | `npm run requests` |
| AI Engineer, no AI skills | Beginner-friendly plan | `npm run requests` |
| Different target location | Location-relevant research | `npm run requests` |
| Search failure | Clear error (502) | `npm test` (Tavily error and no-search cases) |
| Missing target role | HTTP 400 | `npm run requests`, `npm test` |
| Bonus: `weeksAvailable: 8` | 8-week roadmap | `npm run requests` |

To see a real search failure, start the server with an invalid `TAVILY_API_KEY` and send any valid request.

## Requirement checklist

- [x] LangChain `createAgent()` with Tavily Search
- [x] Required fields validated; `currentSkills` is an array of strings (empty allowed)
- [x] Research before market claims (prompt + trace check)
- [x] Findings compared with the user's skills and location
- [x] No fabricated vacancies, statistics or links (prompt + URL verification)
- [x] Insufficient evidence or search failure disclosed
- [x] Only the final agent text returned
- [x] Bonus: `weeksAvailable`
