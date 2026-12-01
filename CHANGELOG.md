# Changelog

All notable changes to this repository are listed here.

## [1.2.0] — 2026-12-02

### Added

- Live-run screenshots for all six projects (55 responses, plus server logs with real tool calls) in each `docs/screenshots/`.
- Project 06: every combined price now comes from `calculate_bundle_price`, and online prices are quoted as the source shows them, each with its own link.
- Backup Gemini models. Set `GEMINI_FALLBACK_MODELS` and, when the main model is busy or its free daily quota is used up, the next model answers. A model with no quota left is skipped until the server restarts. A model that does not answer within 60 seconds counts as busy. A backup model name that no longer exists is skipped. Other errors are never hidden.
- The server log shows which model gave each reply.
- Assignment 01 sends the same complaint in all three tones, to show the facts stay the same.
- Tests for the fallback (111 tests in total).

### Changed

- Default model is now `gemini-3.8-flash`. `gemini-2.5-flash` is no longer available to new accounts.

## [1.1.0] — 2026-12-01

### Added

- One shared `.env` in the main folder for all six projects. Add your keys once.
- `.env.example` in the main folder.
- Settings tests in every project (18 new tests, 71 in total).

### Changed

- Each project reads its own `.env` first, then the shared one. Its own values win.
- Placeholder values such as `your-gemini-api-key-here` now count as missing, with a clear message.
- Project `.env.example` files now only hold the port and optional overrides.

## [1.0.0] — 2026-12-01

### Added

| Project | What was added |
| --- | --- |
| 01 Customer Support | `POST /support/reply` with the Gemini SDK, three tones, policy-based replies, input checks |
| 02 Interview Feedback | `POST /interview/evaluate` with LangChain `invoke`, six-part feedback, **bonus** reference answer |
| 03 Career Research | `POST /career/analyze` agent with Tavily, evidence check, link check, **bonus** `weeksAvailable` |
| 04 University Helpdesk | `POST /helpdesk/chat` agent with the `get_university_information` tool |
| 05 Expense Assistant | `POST /expenses/chat` agent with four calculation tools, **bonus** `add_expense` with real permission |
| 06 Shopping Advisor | `POST /shopping/chat` agent with three store tools and Tavily, **bonus** bundle price tool |
| All | Offline tests (53), test-request scripts, READMEs, banners, test-result images |
| Repository | `docs/TESTING.md`, `docs/SUBMISSION.md`, `LICENSE`, this changelog |
