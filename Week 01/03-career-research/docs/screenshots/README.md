# Screenshots — live run, 2 December 2026

These were made from a real run with real Gemini and Tavily keys.
Terminal 2 shows each request and its response (`npm run requests`).
Terminal 1 shows the server log, including every tool call the agent really made.

The free Gemini plan has a small daily limit per model, so some replies came from a backup model.
The server log shows which model gave each reply. No API key appears in any image.

## Requests and responses

| # | Request | Screenshot |
| --- | --- | --- |
| 1 | Frontend role react skills | [01-frontend-role-react-skills.png](01-frontend-role-react-skills.png) |
| 2 | Backend role node js skills | [02-backend-role-node-js-skills.png](02-backend-role-node-js-skills.png) |
| 3 | Ai engineer no ai skills empty skills array | [03-ai-engineer-no-ai-skills-empty-skills-array.png](03-ai-engineer-no-ai-skills-empty-skills-array.png) |
| 4 | Different target location | [04-different-target-location.png](04-different-target-location.png) |
| 5 | Missing target role expect 400 | [05-missing-target-role-expect-400.png](05-missing-target-role-expect-400.png) |
| 6 | Currentskills not an array expect 400 | [06-currentskills-not-an-array-expect-400.png](06-currentskills-not-an-array-expect-400.png) |
| 7 | Bonus weeksavailable 8 | [07-bonus-weeksavailable-8.png](07-bonus-weeksavailable-8.png) |

## Server log (tool calls)

![Server log](server-log.png)

## Search failure (deliberately wrong Tavily key)

The server was started with an invalid Tavily key. Both searches failed (401), so the API returned
a clear 502 instead of making claims without evidence.

![Search failure response](search-failure-search-failure-wrong-tavily-key.png)

![Search failure server log](search-failure-server-log.png)

## All response screenshots

### Frontend role react skills

![Frontend role react skills](01-frontend-role-react-skills.png)

### Backend role node js skills

![Backend role node js skills](02-backend-role-node-js-skills.png)

### Ai engineer no ai skills empty skills array

![Ai engineer no ai skills empty skills array](03-ai-engineer-no-ai-skills-empty-skills-array.png)

### Different target location

![Different target location](04-different-target-location.png)

### Missing target role expect 400

![Missing target role expect 400](05-missing-target-role-expect-400.png)

### Currentskills not an array expect 400

![Currentskills not an array expect 400](06-currentskills-not-an-array-expect-400.png)

### Bonus weeksavailable 8

![Bonus weeksavailable 8](07-bonus-weeksavailable-8.png)
