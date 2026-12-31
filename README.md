# Conversa AI

> **Turn Your Words Into Confidence.**  
> Your Personal AI Communication Coach.

A full-stack AI-powered communication coaching platform built with **React + Vite + Tailwind CSS + Recharts** on the frontend and **FastAPI + SQLAlchemy 2.0 + PostgreSQL** on the backend, featuring real-time voice conversations (**Deepgram STT**, **OpenAI Chat**, **OpenAI TTS**, **WebSockets**), multi-agent AI group discussions, interview practice, communication analytics, downloadable PDF session reports, and progress tracking.

---

## Project Structure

```text
converse_AI/
├── docker-compose.yml        # Local PostgreSQL 16 service
├── frontend/                 # React + TypeScript + Vite + Tailwind + Recharts
└── backend/                  # FastAPI + SQLAlchemy 2.0 async + Alembic + AI/Voice
```

---

## Quick Start

### 1. Start PostgreSQL
```bash
docker compose up -d
```
*(Or point `DATABASE_URL` in `backend/.env` to your local/hosted PostgreSQL instance. For quick local testing without PostgreSQL, `sqlite+aiosqlite:///./conversa_dev.db` is also supported.)*

### 2. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # Add your OPENAI_API_KEY and DEEPGRAM_API_KEY
alembic upgrade head
python -m app.db.seed
uvicorn app.main:app --reload --port 8000
```
API docs are available at `http://localhost:8000/docs`.

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173`.

---

## Environment Variables

- **`backend/.env.example`**: Database URL, JWT secret, CORS origins, `OPENAI_API_KEY`, `DEEPGRAM_API_KEY`, TTS/STT models, and session guardrails. All API keys remain **exclusively** on the backend.
- **`frontend/.env.example`**: Public API & WebSocket URLs only (`VITE_API_BASE_URL`, `VITE_WS_BASE_URL`).

---

## Running Tests & Checks

```bash
# Backend tests
cd backend && pytest

# Frontend typecheck & production build
cd frontend && npm run build
```

---

## Main Modules

1. **Landing Page** — Marketing hero, feature strip, workflow showcase, and CTAs.
2. **Authentication** — Sign up, login, rotating refresh cookies, forgot password, and single-use WS tickets.
3. **Student Dashboard** — Overall Score, Total Practice, Streak KPIs, 3×2 practice mode grid, progress chart, and Pro Tips.
4. **Practice Mode Selection** — Configure Daily Conversation, Debate, Group Discussion, Interview, Presentation, or Real-Life Situations.
5. **AI Voice Conversation** — Real-time voice stage with glowing AI orb, waveform visualizer, live transcript, and instant coaching feedback.
6. **AI Group Discussion** — 2×2 multi-agent room (`AI Moderator`, `AI Supporter`, `You`, `AI Opponent`) with topic card, tips, and live turn-taking.
7. **Interview Practice** — Role, company type, experience level, question tracker, and STAR-method evaluation.
8. **Communication Analysis** — Cross-session filler-word breakdown, pacing distribution, and skill profile.
9. **Session Reports** — Radial score gauge, 6-metric performance breakdown, WPM & filler stats, strengths, improvements, and PDF download.
10. **Progress Tracking** — Range-filtered trends (`7d`/`30d`/`90d`), skill radar, streak calendar, and milestone badges.
11. **User Settings** — Profile, voice & speech rate, AI coaching style, notifications, and account security.
