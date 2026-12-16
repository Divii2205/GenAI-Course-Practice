# Testing guide

There are two kinds of tests. Use both.

| Kind | Command | Needs keys? | What it proves |
| --- | --- | --- | --- |
| Offline tests | `npm test` | No | Input checks, business rules, tool logic, the agent loop, and 200/400/502 responses |
| Live requests | `npm start`, then `npm run requests` | Yes | The real AI answers each acceptance test |

## 1. Offline tests

Run inside any project folder:

```bash
npm install
npm test
```

How they work without keys:

- Projects 01 and 02 replace the AI with a small stand-in function.
- Projects 03–06 use a **scripted model**. It replays planned AI replies, so the real LangChain agent loop runs (AI asks for a tool → tool runs → AI answers).
- Projects 03 and 06 also use a fake search tool with the same name as Tavily.

Current results:

| Project | Tests |
| --- | ---: |
| 01 Customer Support | 15 passing |
| 02 Interview Feedback | 15 passing |
| 03 Career Research | 18 passing |
| 04 University Helpdesk | 20 passing |
| 05 Expense Assistant | 22 passing |
| 06 Shopping Advisor | 21 passing |
| **Total** | **111 passing** |

Projects 04, 05 and 06 also have a demo that shows the tools working without AI:

```bash
npm run demo:tool     # project 04
npm run demo:tools    # projects 05 and 06
```

## 2. Live requests (for screenshots)

1. Add your keys once to the shared `.env` in the repo's top folder (copy `.env.example` there).
2. Terminal 1: `npm start`
3. Terminal 2: `npm run requests`
4. Take screenshots of the responses in terminal 2.
5. For projects 03–06, also take a screenshot of terminal 1. It shows each tool call, like:

```
[tool] get_expense_breakdown input={} -> 5 categories, highest: shopping
[tool] get_budget_status input={} -> remaining INR 6,500
[expenses] 2 tool call(s): get_expense_breakdown({}) -> success, get_budget_status({}) -> success
```

6. Save them in that project's `docs/screenshots/` folder. Each folder has a list of suggested file names.

You can also use Postman. Send a `POST` request with a JSON body to the endpoint in each README.

## 3. Ports

| Project | Port |
| --- | --- |
| 01 | 3001 |
| 02 | 3002 |
| 03 | 3003 |
| 04 | 3004 |
| 05 | 3005 |
| 06 | 3006 |

## 4. Before you share screenshots

- Make sure no API key is visible.
- Make sure no personal data is visible.
