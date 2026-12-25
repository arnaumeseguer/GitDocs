# GitDocs

[![Stars](https://img.shields.io/github/stars/arnaumeseguer/GitDocs?style=flat-square)](https://github.com/arnaumeseguer/GitDocs/stargazers)
[![Languages](https://img.shields.io/github/languages/count/arnaumeseguer/GitDocs?style=flat-square)](https://github.com/arnaumeseguer/GitDocs)
[![License](https://img.shields.io/badge/license-PolyForm_Noncommercial-blue?style=flat-square)](LICENSE)

GitDocs is a web application that writes the `README.md` of any public GitHub repository. Paste its URL and GitDocs reads the file list, the current README, the dependencies and the main source files, and asks an AI (Groq or Google Gemini) to write the documentation.

> 🪞 The first draft of this README was written by GitDocs itself, and then checked and corrected.

## ✨ Features

- **Repository preview** with its description, language, stars, forks and issues before generating anything.
- **Your style**: length, tone, emojis, sections, six templates and seven output languages.
- **Choice of AI**, with an optional fallback to the other one if the first fails.
- **Rendered preview and Markdown source**, ready to copy or download.
- **Saved READMEs and history**, stored in your browser.
- **Daily limit per visitor**, counted without storing IP addresses.
- **Recovery**: if the connection drops while the AI is writing, the README is not lost.
- Interface in Catalan, Spanish and English.

## 🛠️ Architecture & LLM Integration

```
Browser (React)
    │  /github/repo/…          repository preview
    │  /api/generate/stream    progress and result, as server-sent events
    ▼
FastAPI backend ──→ GitHub          what the AI will read
    ├──→ Groq or Gemini             writes the README
    └──→ PostgreSQL                 daily limit and recovery
```

GitDocs implements the **Strategy Pattern** to handle several AI services in the same way (`backend/strategies.py`):

- `ReadmeStrategy` is the abstract base class. It defines `generate(prompt)` and cleans up the answer.
- `GroqStrategy` uses `openai/gpt-oss-120b` through the Groq SDK.
- `GeminiStrategy` uses `gemini-3.5-flash-lite` through the Google GenAI SDK.

Supporting another AI takes a new class, registered in `STRATEGIES`, and its name in the request model and the interface.

The rest of the backend:

| File | What it does |
| --- | --- |
| `main.py` | Endpoints and the steps of each generation |
| `github.py` | Requests to GitHub |
| `context.py` | Chooses which files the AI reads, within its size limit |
| `prompt.py` | Available options and the prompt built from them |
| `generations.py` | Daily limit and recovery of interrupted READMEs |

The prompt is built on the server, so the API can only be used to write READMEs. The frontend uses React, TypeScript, Vite and React Router, and renders results with `react-markdown`, removing any unsafe HTML.

## 🚀 Running Locally

### Prerequisites

- Docker, for the database
- Python 3.14
- Node.js 22.22 or later, and pnpm
- A free API key from [Groq](https://console.groq.com/keys), [Google AI Studio](https://aistudio.google.com/apikey) or both

### 1. Database

```bash
docker compose up -d
```

This starts PostgreSQL 17 on port 5433, leaving 5432 free for other projects. The table is created automatically. Without a database GitDocs still works, but it counts in memory and forgets everything on restart.

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env           # then add your API keys
uvicorn main:app --reload
```

| Variable | |
| --- | --- |
| `GROQ_API_KEY`, `GEMINI_API_KEY` | At least one is needed |
| `GITHUB_TOKEN` | Optional, raises GitHub's request limit |
| `DATABASE_URL` | Optional, the local database is used by default |
| `DAILY_LIMIT` | READMEs per visitor and day, 5 by default |

The API documentation is at `http://localhost:8000/docs`.

### 3. Frontend

In another terminal:

```bash
cd frontend
pnpm install
pnpm dev
```

Open `http://localhost:5173`.

## 📄 License

Published under the [PolyForm Noncommercial License 1.0.0](LICENSE). You can use it for any noncommercial purpose, such as personal projects, study or research. For commercial use, write to arnaumeseguer2005@gmail.com.

## 🤝 Contributing

Issues and suggestions are welcome. If you find something wrong in a generated README, include the repository and the options you used.
