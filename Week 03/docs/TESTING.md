# Week 3 testing guide

| Kind | Command | Needs keys? | What it proves |
| --- | --- | --- | --- |
| Offline tests | `npm test` in `server` and `client` | No | History order, isolation, clear, save-only-on-success, ids, persistence |
| Stage trace | `npm run trace` in `01-memory-tutor/server` | Yes (`-- --fake` for none) | What the model receives in the stateless, array and Map stages |
| Live scenarios | `npm start`, then `npm run requests` | Yes | Real follow-up answers for every acceptance test |
| Database evidence | `npm run db` in `03-persistent-memory/server` | Database only | The Conversation and Message documents |

## Offline test counts

| Project | Server | Client | Total |
| --- | ---: | ---: | ---: |
| 01 Memory tutor | 15 | — | 15 |
| 02 Multi-chat UI | 15 | 7 | 22 |
| 03 Persistent memory | 10 | 8 | 18 |
| **Total** | | | **55** |

- 01's bonus: the memory service tests use only Node's built-in test runner.
- 03's tests use **mongodb-memory-server** (a real MongoDB in memory) and include a restart check: a second app instance on the same database still sees the history.

## Live checks that need a person or a restart

| Check | How |
| --- | --- |
| Restart (01, 02) | Stop and start the server; reuse an id; the history is gone |
| Restart (03) | `npm run requests`, restart the server, then run the printed `RESTART_ID=… npm run requests` |
| Same UUID in two requests (02) | Browser DevTools → Network: compare the `conversationId` of two messages in one chat |
| 502 shown, no fake reply (02, 03) | Start the server with a wrong `GEMINI_API_KEY` and send a message |

Screenshots from the live run are in each project's `docs/screenshots` folder.
