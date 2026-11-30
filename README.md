# Bol Seva

Voice-first navigator for Tamil Nadu government services. Users speak a request in natural language, and Bol Seva routes it through a hierarchical portal catalog (`path.json`), opens the matching service page, and responds using voice.

## Features

- **Voice Interaction:** Uses the browser's Web Speech API for speech-to-text (STT) and text-to-speech (TTS).
- **AI Service Routing:** Routes user queries via OpenRouter across the Tamil Nadu government service tree in `path.json` to locate the relevant page or service.
- **Responsive Stage UI:** Single-page interface (`stage.html`) with an embedded page view, mobile/desktop viewport toggle, and a collapsible voice assistant bar.
- **Multi-Mode Deployment:** Runs with Docker Compose, standalone Python, Vercel serverless functions, or Streamlit.

## Quick Start (Docker)

Start the app with a single command:

```bash
docker-compose up
```

Then open [http://localhost:3000](http://localhost:3000).

> **Note:** No `.env` file or API key is required to launch the app and view the main interface. If `OPENROUTER_API_KEY` is not set, the UI displays a missing-key notice when voice routing is triggered.

## Running Locally (Python)

```bash
pip install -r requirements.txt
python app.py
```

The server listens on `http://0.0.0.0:3000` (or the port specified by `PORT`).

To enable AI routing locally, copy `.env.example` to `.env` and add your OpenRouter API key:

```bash
cp .env.example .env
```

## Environment Variables

See [`.env.example`](.env.example):

| Variable | Description | Default |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | OpenRouter API key for query routing | `""` |
| `OPENROUTER_MODEL` | Model identifier used via OpenRouter | `openai/gpt-4o-mini` |
| `PORT` | Port for the standalone HTTP server | `3000` |

## Vercel Deployment

`app.py` exports a top-level `handler` (`BaseHTTPRequestHandler`) class compatible with Vercel's Python serverless runtime. Set `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`) in your Vercel project environment variables.

## Project Structure

- `app.py` — Serves `stage.html` with injected configuration and catalog data; supports standalone HTTP, Vercel `handler`, and Streamlit.
- `stage.html` — Single-page frontend containing the viewport, voice controls, Web Speech API integration, and OpenRouter client logic.
- `path.json` — Hierarchical Tamil Nadu government portal path and service description tree.
- `Dockerfile` & `docker-compose.yml` — Container build and one-command startup configuration.
- `.env.example` — Template for environment variables.
- `requirements.txt` — Python dependencies (`python-dotenv`).
