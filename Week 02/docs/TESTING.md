# Week 2 testing guide

| Kind | Command (in `server` or `client`) | Needs keys? | What it proves |
| --- | --- | --- | --- |
| Offline tests | `npm test` | No | Rules, status codes, what is saved, prompt structure |
| Live scenarios | `npm run seed`, `npm start`, then `npm run requests` | Yes | Real AI answers for every acceptance test |
| Database evidence | `npm run db` | Database only | The documents that were actually saved |

## How the offline tests work

- Servers use **mongodb-memory-server**: a real MongoDB that runs in memory during the test. The first run downloads it once.
- The AI is replaced by a small fake that records exactly what it was sent, so tests can check the prompts and that no AI call happens when it should not.
- Clients test their helper functions with Node's own test runner, and `npm run build` checks the React code compiles.

| Project | Server | Client | Total |
| --- | ---: | ---: | ---: |
| 01 StudyPilot plan preview | 17 | 4 | 21 |
| 02 Interview prep | 10 | 4 | 14 |
| 03 Project review | 11 | 2 | 13 |
| **Total** | | | **48** |

## Live run

1. Fill in the shared `.env` (`GEMINI_API_KEY`, `GEMINI_MODEL`, `MONGO_URI`).
2. `server`: `npm install`, `npm run seed`, `npm start`.
3. Second terminal, `server`: `npm run requests` — prints every scenario with its HTTP status.
4. `npm run db` — prints the saved records.
5. `client`: `npm run dev` and use the app in the browser.

Seed scripts only touch each project's own database (`w2-study-pilot`, `w2-interview-prep`, `w2-project-review`) and use synthetic data.

Screenshots from the live run are in each project's `docs/screenshots` folder.
