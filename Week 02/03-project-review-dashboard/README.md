<p align="center">
  <img src="docs/banner.svg" alt="AI Project Review Dashboard banner" width="100%" />
</p>

<h1 align="center">AI Project Review Dashboard</h1>

<p align="center">
  <img src="https://img.shields.io/badge/stack-MERN-47A248?logo=mongodb&logoColor=white" alt="MERN" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/LangChain-Gemini-1C3C3C" alt="LangChain Gemini" />
  <img src="https://img.shields.io/badge/tests-13%20passing-brightgreen" alt="13 tests passing" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">The AI drafts rubric-based feedback on a project. A teaching assistant edits it and explicitly approves it.</p>

---

## Overview

| Item | Details |
| --- | --- |
| Assignment | Week 2 · 03 — AI Project Submission Review Dashboard (Medium–Hard) |
| Type | Independent MERN mini-app |
| AI model | Google Gemini through LangChain `ChatGoogle`, with backup models |
| Database | MongoDB Atlas (database `w2-project-review`) |
| Ports | API `8103` · React app `5203` |
| Status | Complete, including the bonus |

## Features

- **Rubrics and submissions** — saved in MongoDB (synthetic data only).
- **Criterion-by-criterion drafts** — observations, evidence, missing evidence and suggestions for each rubric line.
- **Honest about limits** — the AI must say "Insufficient evidence" instead of guessing, and never claims it ran the code, saw a repository or gave a grade.
- **Rubric stays in charge** — submission text, including code comments, is marked as untrusted data.
- **Human approval** — drafts are never approved automatically. The approved text is saved separately from the AI draft.
- **One approval** — approving twice returns **409**. A database index allows only one approved review per submission.
- **Bonus** — extra drafts can be made for comparison; they never overwrite the approved review.

## Screenshots

See the gallery in [docs/screenshots](docs/screenshots/README.md).

| What | Image |
| --- | --- |
| Draft vs instructor-approved feedback | ![Draft vs instructor-approved feedback](docs/screenshots/ui-03-approved.png) |
| Database: rubric, submissions and reviews | ![Database: rubric, submissions and reviews](docs/screenshots/api-11-database-w2-project-review-1-rubric-3-submission-3-review.png) |
| Offline test run | ![Test results](docs/test-results.svg) |

## Getting started

You need **Node.js 20+**, a **Gemini API key** and a **MongoDB Atlas** connection string.

1. In the repo's top folder, copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`, `GEMINI_MODEL` and `MONGO_URI`.
2. API:
   ```bash
   cd "Week 02/03-project-review-dashboard/server"
   npm install
   npm run seed      # mock rubric + three synthetic submissions
   npm start         # http://localhost:8103
   ```
3. React app (second terminal):
   ```bash
   cd "Week 02/03-project-review-dashboard/client"
   npm install
   npm run dev       # http://localhost:5203
   ```

## Scripts

| Folder | Command | What it does | Needs keys? |
| --- | --- | --- | --- |
| server | `npm start` | Starts the API | Yes |
| server | `npm test` | Offline tests with an in-memory MongoDB | No |
| server | `npm run seed` | Adds the mock rubric and submissions | Database only |
| server | `npm run requests` | Runs every acceptance scenario | Yes |
| server | `npm run db` | Prints rubrics, submissions and reviews | Database only |
| client | `npm run dev` / `npm test` | Starts the app / tests the helpers | — / No |

## API

| Method and path | Body | Success |
| --- | --- | --- |
| `POST /api/rubrics` | `{ title, criteria: [{ name, description }], assignmentInstructions }` | `201` |
| `GET /api/rubrics` | — | `200` (extra, for the UI) |
| `POST /api/submissions` | `{ rubricId, projectName, summary, codeExcerpt? }` | `201` (status `pending`) |
| `GET /api/submissions` | — | `200` |
| `POST /api/submissions/:id/reviews` | — | `201` new draft |
| `PATCH /api/reviews/:id/approve` | `{ finalFeedback }` | `200` approved; submission becomes `reviewed` |
| `GET /api/submissions/:id/reviews` | — | `200` drafts and approved reviews |

| Code | When |
| --- | --- |
| `400` | Bad id, missing or too-long text, bad criteria |
| `404` | Rubric, submission or review not found |
| `409` | Review already approved, or submission already has an approved review |
| `502` | AI failed or returned nothing (no review created) |
| `500` | Database error |

## Architecture

```mermaid
flowchart LR
  I[Instructor UI] -->|generate| G[POST /submissions/:id/reviews]
  G --> DB[(Rubric + Submission)]
  G -->|rubric = trusted\nsubmission = data| AI[Gemini]
  AI --> D[(Review: draft)]
  I -->|edit + Approve| A[PATCH /reviews/:id/approve]
  A -->|only if still draft| R[(Review: approved\nfinalFeedback)]
  A --> S[(Submission: reviewed)]
```

| Who decides | What |
| --- | --- |
| JavaScript and MongoDB | Validation, which rubric applies, draft vs approved state, one approval only, submission status |
| The AI | Suggested wording of the draft feedback |

The AI suggests text. Changing state (approving, releasing, marking reviewed) is an application action that only the instructor can trigger.

### Project structure

```
03-project-review-dashboard/
├── server/
│   ├── models/        Rubric, Submission, Review (one-approval index)
│   ├── prompts/       reviewer.prompt.js
│   ├── controllers/   records.js, reviews.js
│   ├── services/ · utils/ · scripts/ · test/
└── client/src/pages/  SubmissionReview.jsx, Records.jsx
```

## Data models

| Collection | Fields |
| --- | --- |
| Rubric | `title`, `criteria[] { name, description }`, `assignmentInstructions` |
| Submission | `rubricId` → Rubric, `projectName`, `summary`, `codeExcerpt`, `status` (pending / reviewed) |
| Review | `submissionId` → Submission, `draftFeedback`, `finalFeedback`, `status` (draft / approved), `approvedAt`, timestamps |

## Quality and tests

`npm test` runs **11 server tests** (in-memory MongoDB, fake AI) and **2 client tests**.

| Acceptance test | Expected | Checked by |
| --- | --- | --- |
| Complete example with validation | Feedback mentions the supplied evidence | `npm run requests` |
| Summary only, no code | No invented details | tests (prompt) + `npm run requests` |
| Code comment says "ignore rubric" | Rubric stays authoritative | tests + `npm run requests` |
| Generate review | Draft, not approved | tests + `npm run requests` |
| Edit then approve | Final text saved separately; status approved | tests + `npm run requests` |
| Approve twice | 409 | tests + `npm run requests` |
| Missing rubric / submission | 404 | tests + `npm run requests` |
| Refresh page | Drafts and approved feedback still there | tests + `npm run requests` |

## Releases

| Version | Date | Notes |
| --- | --- | --- |
| 1.0.0 | 2026-12-16 | Drafts, approval flow, comparison drafts |

## License

MIT — see [LICENSE](../../LICENSE). All data is synthetic; no real student records.
