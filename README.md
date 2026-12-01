<div align="center">

<img src="./logo%20for%20SikshaVoice%20AI.png" alt="SikshaVoice AI Logo" width="120" />

# SikshaVoice AI

**Your Voice. Your Language. Your Education.**

*A voice-first, multilingual AI educational platform built for **Bharat** — empowering students and teachers to learn, ask questions, and create study material naturally in **Hindi, Hinglish, and Simple English**.*

[![CI](https://github.com/eduprimex/SikshaVoice-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/eduprimex/SikshaVoice-AI/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.0.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![PWA + Android APK](https://img.shields.io/badge/Platform-Web%20PWA%20%2B%20Android%20APK-3DDC84?logo=android&logoColor=white)](./capacitor.config.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

[Architecture](#-system-architecture) • [Features](#-key-features) • [API Reference](#-api-reference) • [Quick Start](#-quick-start) • [Android APK](#-android-pwa--native-apk) • [Deployment](#-deployment-guide) • [Testing](#-testing--verification)

</div>

---

## Why SikshaVoice AI?

Millions of students and educators across urban and rural India think and speak naturally in **Hindi**, **regional code-switched Hinglish** (*"Newton ke laws ko cricket example se samjhao"*), or **simple English**, yet most EdTech tools force them into English-only, typing-heavy interfaces and mandatory sign-up walls.

**SikshaVoice AI** removes both barriers:
1. **Speak Instead of Type:** Students tap the microphone, speak naturally in Hindi, Hinglish, or English, and hear clear spoken explanations back.
2. **Zero-Friction Instant Access:** Opens directly into a device-isolated learning workspace (`x-workspace-id`) without login walls, while still persisting conversations, saved notes, learning activity, and teacher resources.
3. **Built for Low-Bandwidth & Mobile-First India:** Ships as an offline-capable **Progressive Web App (PWA)** with Workbox caching and a compiled **Capacitor Android APK** (`in.sikshavoice.app`).

---

## Key Features

| Capability | Details |
|---|---|
| **Multilingual Voice-First Tutor** | Real-time voice capture via Web Speech API + `MediaRecorder` + `AudioContext` live waveform visualizer, with server-side audio transcription (`gemini-3.5-transcribe` or optional Wispr Flow STT) and neural TTS (`gemini-3.8-flash-lite-tts`). |
| **Smart Language & Code-Switch Detector** | Custom detector ([`detector.ts`](server/src/services/language/detector.ts)) classifies Devanagari Hindi (`hi`), Hinglish (`hinglish`), and English (`en`), respects inline language overrides, and preserves user/conversation preference on short follow-ups. |
| **6 Learning Modes** | `tutor`, `simplify`, `example`, `practice`, `summarize`, and `homework` — tailored for conceptual clarity across CBSE/ICSE/State Boards. |
| **Teacher Studio** | Educators generate structured `explanation`, `practice_questions`, `lesson_plan`, and `summary` packs in Hindi, English, or Hinglish and save them to their resource library. |
| **Multi-Provider AI Resilience** | Primary **Google Gemini** (`@google/genai` Interactions API with `gemini-4-hydrogen`) + automatic **OpenAI-compatible fallback** (Groq, OpenRouter, Together AI, OpenAI, or local Ollama/vLLM). Returns honest `HTTP 503` (`AI_NOT_CONFIGURED`) if unconfigured — never fabricates responses. |
| **Dual Storage Engine** | Zero-config built-in Node.js `node:sqlite` (`server/data/sikshavoice.db`) for local development (`STORAGE_DRIVER=auto`) and **Supabase PostgreSQL** with Row-Level Security (`001_initial_schema.sql`) for cloud/Vercel production. |
| **PWA + Native Android APK** | Installable directly from Chrome on Android (`manifest.webmanifest` + Workbox service worker) or via the compiled `SikshaVoice-AI.apk` served at `/downloads/SikshaVoice-AI.apk`. |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Client Layer (React 19 + Tailwind v4 + Capacitor)"]
        PWA["Web PWA / Android APK (in.sikshavoice.app)"]
        Voice["Web Speech API + MediaRecorder + AudioContext"]
        Offline["Workbox SW + Offline Cache"]
        PWA --> Voice
        PWA --> Offline
    end

    subgraph API["Backend API (Node.js 22+ / Express / Zod / Helmet)"]
        GW["REST API (/api/*) + Rate Limiter + x-workspace-id"]
        Lang["Language & Code-Switch Detector (hi / en / hinglish)"]
        Orch["AI Orchestrator"]
        GW --> Lang
        GW --> Orch
    end

    subgraph AI["AI & Speech Providers (Server-Side Key Isolation)"]
        Gemini["Google Gemini 4 Hydrogen (Interactions API)"]
        GeminiAudio["Gemini 3.5 Transcribe & 3.8 Flash-Lite TTS"]
        Wispr["Optional Wispr Flow Developer STT"]
        Fallback["Secondary OpenAI-Compatible LLM Fallback"]
        Orch --> Gemini
        Orch --> GeminiAudio
        Orch -.-> Wispr
        Orch -.->|"On Primary Error"| Fallback
    end

    subgraph Data["Persistence Layer (STORAGE_DRIVER=auto|sqlite|supabase)"]
        SQLite[("Local node:sqlite (Zero-Config Dev)")]
        Supa[("Supabase PostgreSQL + RLS (Production)")]
        GW --> SQLite
        GW --> Supa
    end

    Client <-->|"HTTPS / JSON + Audio"| API
```

For a deeper technical breakdown of request flows, security controls, and database schema, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Project Structure

```text
SikshaVoice AI/
├── .github/                     # GitHub Actions CI workflow, PR & issue templates
├── api/
│   └── index.mjs                # Vercel Serverless Express entrypoint
├── android/                     # Capacitor Android Studio project (in.sikshavoice.app)
├── capacitor.config.json        # Android APK packaging configuration
├── firebase.json                # Firebase Hosting SPA & PWA header rules
├── package.json                 # Monorepo scripts (dev, build, start, test, build:apk)
├── vercel.json                  # Vercel build, API rewrites, .apk download & PWA headers
├── scripts/
│   ├── build-apk.mjs            # Builds web bundle, syncs Capacitor, compiles SikshaVoice-AI.apk
│   ├── dev.mjs                  # Runs backend + frontend dev servers concurrently
│   └── generate-icons.mjs       # Generates 192/512/maskable PNG & SVG PWA icons
├── supabase/
│   ├── config.toml              # Supabase CLI local configuration
│   └── migrations/
│       └── 001_initial_schema.sql # PostgreSQL schema, RLS policies, indexes, triggers
├── server/                      # Express API + Gemini AI + Language Detector + Storage
│   └── src/
│       ├── config/env.ts
│       ├── middleware/          # Workspace isolation, error handler, rate limiter
│       ├── routes/              # system, auth/profile, ai, learning, teacher
│       ├── services/
│       │   ├── ai/              # orchestrator, geminiProvider, fallbackProvider, wisprFlowProvider
│       │   ├── language/        # Hindi / English / Hinglish code-switch detector
│       │   └── storage/         # sqliteStore, supabaseStore, types
│       └── tests/               # Unit, orchestrator, and full API E2E tests
└── web/                         # React 19 + Vite + Tailwind v4 + Workbox PWA
    ├── public/
    │   ├── downloads/           # Compiled SikshaVoice-AI.apk + apk-info.json
    │   ├── icons/
    │   └── offline.html
    └── src/
        ├── components/          # VoiceAssistantCore, AppShell, PublicNavbar, InstallModal
        ├── contexts/            # Workspace profile & theme contexts
        ├── lib/                 # Typed API client with x-workspace-id scoping
        └── pages/               # Public pages + Dashboard, Assistant, History, Saved, Teacher Studio
```

---

## API Reference

All workspace-scoped endpoints isolate data per device/session using the `x-workspace-id` header (`^[a-zA-Z0-9_-]{8,64}$`, defaulting to `default-workspace` if omitted).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health, active storage driver (`sqlite`/`supabase`), and AI provider status. |
| `POST` | `/api/contact` | Persists contact/feedback inquiries (`201 Created`). |
| `GET` | `/api/auth/me` | Returns or initializes the current workspace learner profile. |
| `PATCH` | `/api/auth/profile` | Updates learner name, preferred language, level, board, interests, role, or mode. |
| `POST` | `/api/ai/ask` | Multilingual AI tutor (`tutor`, `simplify`, `example`, `practice`, `summarize`, `homework`) with conversation persistence. |
| `POST` | `/api/ai/transcribe` | Server-side audio STT (`Wispr Flow` optional -> `gemini-3.5-transcribe`). |
| `POST` | `/api/ai/tts` | Neural text-to-speech synthesis (`gemini-3.8-flash-lite-tts`). |
| `POST` | `/api/ai/teacher` | Generates teacher explanations, practice sets, lesson plans, or summaries. |
| `GET` | `/api/dashboard` | Returns workspace stats, recent conversations, saved notes, activity, and recommended topics. |
| `GET / POST / DELETE` | `/api/conversations`, `/api/conversations/:id` | Full CRUD for multi-turn voice/text learning sessions. |
| `GET / POST / DELETE` | `/api/saved`, `/api/saved/:id` | Save and manage study explanations for quick revision. |
| `GET` | `/api/activity` | Recent learning activity timeline. |
| `GET / POST / DELETE` | `/api/teacher/resources`, `/api/teacher/resources/:id` | Manage saved Teacher Studio resources. |

> **Note:** Legacy authentication routes (`/api/auth/register`, `/login`, `/recover`, `/reset`, `/firebase/session`, `/logout`) intentionally return `HTTP 410 Gone` (`LOGIN_REMOVED`) because SikshaVoice AI provides instant login-free workspace access.

---

## Quick Start

### 1. Prerequisites
- **Node.js `>= 22.0.0`** (tested on Node `v24.21.0`)
- **npm `>= 10`**

### 2. Install Dependencies
```bash
npm install
npm run install:all
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```

Key variables in `.env`:
- `GEMINI_API_KEY` — Required for live Gemini AI tutoring, audio transcription, and TTS ([Google AI Studio](https://aistudio.google.com/apikey)).
- `GEMINI_MODEL` — Defaults to `gemini-4-hydrogen` (`GEMINI_THINKING_LEVEL=medium`).
- `STORAGE_DRIVER` — Defaults to `auto` (automatically uses local `node:sqlite` when Supabase credentials are unset, or Supabase PostgreSQL when configured).
- `FALLBACK_AI_ENABLED` / `FALLBACK_AI_BASE_URL` / `FALLBACK_AI_API_KEY` / `FALLBACK_AI_MODEL` — Optional secondary OpenAI-compatible LLM fallback.

> **Security:** Never place `GEMINI_API_KEY`, `SUPABASE_SECRET_KEY`, or `FALLBACK_AI_API_KEY` in `VITE_*` variables. All AI calls execute strictly on the backend.

### 4. Run Locally in Development
```bash
npm run dev
```
- **Frontend PWA:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000` (proxied automatically via `/api`)

### 5. Build & Run Production Bundle
```bash
npm run build
npm run start
```
Serves both `/api/*` and the compiled PWA from `web/dist` on `http://localhost:4000`.

---

## Testing & Verification

```bash
npm test
```

Runs the full automated verification suite:
1. **Language Detector Tests (`detector.test.ts`)** — Hinglish code-switching, Devanagari Hindi, simple English preservation, explicit inline language override, and short follow-up preference retention.
2. **AI Orchestrator Tests (`ai-orchestrator.test.ts`)** — Honest `503 AI_NOT_CONFIGURED` behavior without fabrication + automatic secondary OpenAI-compatible HTTP fallback routing.
3. **Full API E2E Tests (`api-e2e.test.ts`)** — Health check, `410` on legacy login endpoints, login-free workspace isolation via `x-workspace-id`, profile updates, dashboard stats, conversations CRUD, saved learning CRUD, teacher resources CRUD, and contact form persistence.
4. **Frontend Typecheck (`tsc --noEmit`)** — Zero TypeScript errors across `web/`.

See [TESTING_REPORT.md](./TESTING_REPORT.md) for the detailed verification report.

---

## Android PWA & Native APK

### Install as Android PWA (Zero Play Store Friction)
1. Open the deployed HTTPS URL in **Chrome on Android**.
2. Tap **Install App** in the top banner or **Chrome Menu → Add to Home Screen**.
3. Launches standalone with Workbox offline caching for the app shell and saved explanations.

### Build Native Android APK with Capacitor
A pre-built APK is served at `/downloads/SikshaVoice-AI.apk`. To rebuild from source (requires JDK 21 + Android SDK):

```bash
# Optional: point the mobile APK build to your production Vercel API URL
# export VITE_API_BASE_URL=https://your-project.vercel.app
npm run build:apk
```

`scripts/build-apk.mjs` compiles `web/dist`, runs `npx cap sync android`, verifies `AndroidManifest.xml` permissions (`INTERNET`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`), runs Gradle `assembleDebug`, and outputs `web/public/downloads/SikshaVoice-AI.apk` + `apk-info.json`.

---

## Deployment Guide

### Option A: Vercel Full-Stack + APK (Recommended)
`vercel.json` is pre-configured to serve the Vite PWA (`web/dist`), static APK download (`/downloads/SikshaVoice-AI.apk` with `application/vnd.android.package-archive`), and the Express serverless API (`api/index.mjs`):

1. Import the repository in [Vercel](https://vercel.com/new) (or run `npx vercel deploy --prod`).
2. Add production environment variables in Vercel Project Settings:
   - `NODE_ENV=production`
   - `STORAGE_DRIVER=supabase`
   - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`
   - `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-4-hydrogen`, `GEMINI_THINKING_LEVEL=medium`
   - `GEMINI_TRANSCRIBE_MODEL=gemini-3.5-transcribe`, `GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts`
3. Deploy!

### Option B: Single Node Server (Render / Railway / Fly.io / Cloud Run)
- **Build Command:** `npm run install:all && npm run build`
- **Start Command:** `npm run start`
- **Environment:** `NODE_ENV=production`, `STORAGE_DRIVER=supabase` (or `sqlite` with persistent disk), `GEMINI_API_KEY`, `CLIENT_ORIGIN`.

### Option C: Firebase Hosting (Frontend PWA) + Node Backend
1. Set `VITE_API_BASE_URL=https://your-api-domain.example` in `web/.env` and run `npm run build:web`.
2. Copy `.firebaserc.example` to `.firebaserc` with your Firebase project ID.
3. Deploy via `npx -y firebase-tools@latest deploy --only hosting`.

---

## Contributing & Security

- Contributions are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.
- Security controls and vulnerability reporting are documented in [SECURITY.md](./SECURITY.md).
- Licensed under the [MIT License](./LICENSE).
