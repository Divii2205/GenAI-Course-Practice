<p align="center">
  <img src="docs/banner.svg" alt="GenAI Course Practice banner" width="100%" />
</p>

<h1 align="center">GenAI Course Practice</h1>

<p align="center">
  <img src="https://img.shields.io/badge/weeks-3-blue" alt="3 weeks" />
  <img src="https://img.shields.io/badge/tests-214%20passing-brightgreen" alt="214 tests passing" />
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white" alt="Node 20+" />
  <img src="https://img.shields.io/badge/stack-Express%20%7C%20React%20%7C%20MongoDB-000000" alt="Express, React, MongoDB" />
  <img src="https://img.shields.io/badge/AI-Gemini%20%7C%20LangChain%20%7C%20Tavily-4285F4" alt="Gemini, LangChain, Tavily" />
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" />
</p>

<p align="center">AI engineering course work, one folder per week. Each assignment is a complete project with its own README, tests and screenshots.</p>

---

## Weeks

| Week | Topics | Assignments | Folder |
| --- | --- | --- | --- |
| 1 | Gemini SDK, LangChain, Tavily, custom tools, AI agents | 6 backend services | [Week 01](Week%2001) |
| 2 | Full-stack AI apps, dynamic prompts, MongoDB persistence, human approval | 3 MERN apps | [Week 02](Week%2002) |
| 3 | Stateless LLMs, conversation ids, React chat state, MongoDB chat memory | 3 milestones | [Week 03](Week%2003) |

| Week | Offline tests |
| --- | ---: |
| 1 | 111 |
| 2 | 48 |
| 3 | 55 |
| **Total** | **214** |

## Shared setup

All projects read one settings file in this top folder.

```bash
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
# open .env and fill in your keys (see the comments in the file)
```

| Setting | Used by |
| --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` | All projects |
| `TAVILY_API_KEY` | Week 1 projects 03 and 06 |
| `MONGO_URI` | Week 2 projects and Week 3 project 03 (MongoDB Atlas) |

`.env` is ignored by Git. Never commit it.

## Repository structure

```
.
├── Week 01/        six backend services (see its README)
├── Week 02/        three full-stack AI apps (React + Express + MongoDB)
├── Week 03/        three chat-memory milestones
├── docs/           shared images
├── .env.example    settings template
├── CHANGELOG.md
└── LICENSE
```

## Releases

See [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE). All sample data is fictional.
