# SikshaVoice AI

**Tagline:** *Your Voice. Your Language. Your Education.*

SikshaVoice AI is an AI-powered multilingual voice-first educational platform built for the **Build for Bharat** innovation challenge. It is designed for students and educators across urban and rural India who learn more comfortably by speaking in **Hindi, English, or Hinglish** than typing into text-heavy interfaces.

---

## Core Architecture

SikshaVoice AI serves both the **responsive web application** and the **installable Android-ready PWA** (plus **Capacitor** Android packaging configuration) from a single unified backend, account system, database schema, and AI orchestration layer:

- **Frontend & PWA (`web/`):** React 19, TypeScript, Tailwind CSS v4, React Router, `vite-plugin-pwa` (Workbox offline caching + `manifest.webmanifest`), Web Speech API (`SpeechRecognition` & `SpeechSynthesis`), `MediaRecorder` + `AudioContext` live waveform visualizer, IndexedDB/localStorage offline cache for saved explanations, and `@capacitor/core` + `@capacitor/android` packaging (`capacitor.config.json`).
- **Backend API (`server/`):** Node.js 24, TypeScript, Express, Zod validation, `helmet` security headers, CORS, sliding-window rate limiting, and server-side AI key isolation.
- **AI Orchestration (`server/src/services/ai/`):**
  - **Primary Intelligence:** Google Gemini API via official `@google/genai` SDK (`gemini-4-hydrogen` via Interactions API, `gemini-3.5-transcribe` for server-side speech transcription fallback, and `gemini-3.8-flash-lite-tts` for neural text-to-speech).
  - **Secondary Fallback Adapter:** Configurable OpenAI-compatible `/chat/completions` adapter (`FALLBACK_AI_ENABLED=true`) supporting Groq, OpenRouter, Together AI, OpenAI, or self-hosted Ollama/vLLM. Preserves the user's question and surfaces transparent provider/fallback status if the primary service fails.
- **Database & Authentication (`supabase/migrations/` & `server/src/services/`):**
  - **Authentication:** Exclusively **Firebase Authentication** (`firebase` web SDK + `firebase-admin` server-side ID token verification) supporting **Sign in with Google** and **Sign in with Apple** only (legacy email/password endpoints return `HTTP 410`).
  - **Database Persistence:** Built-in Node 24 `node:sqlite` (`server/data/sikshavoice.db`) activated automatically when `STORAGE_DRIVER=auto`, or Supabase PostgreSQL (`001_initial_schema.sql`) when Supabase credentials are configured.

---

## Project Structure

```text
SikshaVoice AI/
├── .env.example                 # Environment variable template (never commit real secrets)
├── api/
│   └── index.mjs                # Vercel Serverless Fluid Compute Express entrypoint
├── android/                     # Capacitor Android Studio native project (in.sikshavoice.app)
├── capacitor.config.json        # Android APK packaging config (in.sikshavoice.app)
├── firebase.json                # Firebase Hosting SPA + PWA header rules
├── package.json                 # Monorepo scripts (dev, build, start, test, build:apk)
├── README.md                    # Documentation & deployment guide
├── TESTING_REPORT.md            # Automated & runtime verification report
├── vercel.json                  # Vercel build, API rewrites, .apk download & PWA headers
├── scripts/
│   ├── build-apk.mjs            # Builds web bundle, syncs Capacitor, & compiles SikshaVoice-AI.apk
│   ├── dev.mjs                  # Runs backend + frontend dev servers concurrently
│   └── generate-icons.mjs       # Generates crisp 192/512/maskable PNG & SVG PWA icons
├── supabase/
│   ├── config.toml              # Supabase CLI local configuration
│   └── migrations/
│       └── 001_initial_schema.sql # PostgreSQL schema, RLS policies, indexes, triggers
├── server/                      # Express API + Gemini AI + Storage drivers
│   └── src/
│       ├── config/env.ts
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       │   ├── ai/
│       │   ├── language/detector.ts
│       │   └── storage/
│       └── tests/
└── web/                         # React + Vite + Tailwind v4 + Workbox PWA
    ├── public/
    │   ├── downloads/           # Compiled SikshaVoice-AI.apk + apk-info.json
    │   ├── icons/
    │   └── offline.html
    └── src/
        ├── components/
        ├── contexts/
        ├── lib/
        └── pages/
```

---

## Setup Instructions

### 1. Prerequisites
- **Node.js `>= 22.0.0`** (tested on Node `v24.21.0`)
- **npm `>= 10`**

### 2. Install Dependencies

```bash
npm run install:all
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the repository root:

```bash
cp .env.example .env
```

Key variables:
- **`GEMINI_API_KEY`**: Required for live Gemini 4 Hydrogen responses, Gemini 3.5 audio transcription, and Gemini 3.8 TTS. Obtain from [Google AI Studio](https://aistudio.google.com/apikey).
- **`GEMINI_MODEL`**: Defaults to `gemini-4-hydrogen` (`GEMINI_THINKING_LEVEL=medium`).
- **`FALLBACK_AI_ENABLED` / `FALLBACK_AI_BASE_URL` / `FALLBACK_AI_API_KEY` / `FALLBACK_AI_MODEL`**: Optional secondary OpenAI-compatible fallback model.
- **`SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`**: Optional for local dev (automatically uses local `node:sqlite` when unset); required for production Supabase Postgres & Auth.
- **`JWT_SECRET`**: Strong 32+ character secret for local session signing.

> **Important Security Note:** Never place `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` into `VITE_*` variables. All AI calls execute strictly through `/api/ai/*` on the backend.

### 4. Supabase Database Setup (Production / Cloud Mode)

1. Create a Supabase project in your dashboard or CLI.
2. Run the SQL migration [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the Supabase SQL Editor (or via `supabase db push`).
3. Set `STORAGE_DRIVER=supabase`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env`.

### 5. Run Locally in Development

```bash
npm run dev
```

- Frontend PWA dev server: `http://localhost:5173`
- Backend API server: `http://localhost:4000` (proxied seamlessly via `/api`)

### 6. Build & Run Production Bundle

```bash
npm run build
npm run start
```

The Node.js server serves both `/api/*` and the compiled production PWA from `web/dist` on `http://localhost:4000`.

---

## Running Tests

```bash
npm test
```

Runs:
1. Language detector unit tests (Hindi, English, Hinglish, explicit language override, short follow-ups).
2. AI orchestrator tests (honest `AI_NOT_CONFIGURED` `503` behavior without fabrication + live secondary HTTP fallback routing).
3. Full API E2E test suite (health, registration, login, logout, token revocation, password recovery/reset, onboarding profile, empty dashboard verification, conversations CRUD, saved learning, teacher resources, and contact form persistence).
4. Frontend TypeScript typecheck (`tsc --noEmit`).

---

## Android PWA Installation & Capacitor APK Packaging

### Install as Android PWA (Zero Play Store Friction)
1. Deploy over HTTPS (or test locally via `localhost` / port-forwarding).
2. Open SikshaVoice AI in **Chrome on Android**.
3. Tap **Install App** in the top banner or **Chrome Menu → Add to Home Screen**.
4. Launches standalone without browser chrome, caches the app shell, and keeps saved explanations readable offline.

### Package as Native Android APK with Capacitor

A compiled APK (`web/public/downloads/SikshaVoice-AI.apk`) is served directly from the web app's **Install App** modal (`/downloads/SikshaVoice-AI.apk`).

To rebuild the signed debug APK after frontend changes (or pointing `VITE_API_BASE_URL` to your deployed Vercel domain):

```bash
# Optional: point mobile APK builds to your Vercel backend URL
# export VITE_API_BASE_URL=https://your-project.vercel.app
npm run build:apk
```

What `npm run build:apk` runs automatically:
1. Builds `web/dist` (`npm run build:web`) and runs `npx cap sync android`.
2. Ensures `android/app/src/main/AndroidManifest.xml` permissions (`INTERNET`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`) and launcher icons are packaged.
3. Invokes Android Gradle (`gradlew assembleDebug`) using JDK 21 and the Android SDK.
4. Outputs the compiled installer to `web/public/downloads/SikshaVoice-AI.apk` and `web/public/downloads/apk-info.json` (plus `web/dist/downloads/`).

Inside the installed Android APK, users can also set or override a custom backend URL under **Profile & Settings → Android App (.apk) & Backend Endpoint**.

---

## Deployment Guide

### Option A: Deploy Full-Stack + APK on Vercel (Recommended)

`vercel.json` is pre-configured to deploy the Vite PWA (`web/dist`), static APK download (`/downloads/SikshaVoice-AI.apk` with `application/vnd.android.package-archive`), and the Express API serverless function (`api/index.mjs`) on a single domain:

1. Import the repository in [Vercel](https://vercel.com/new) (or run `npx vercel deploy --prod` from the project root).
2. Add these **Environment Variables** in Vercel Project Settings (keep secret keys on the server only — never prefix secrets with `VITE_`):
   - `NODE_ENV=production`
   - `STORAGE_DRIVER=supabase`
   - `FIREBASE_PROJECT_ID=sikshavoice-ai`
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`
   - `SUPABASE_JWKS_URL`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL=gemini-4-hydrogen`
   - `GEMINI_THINKING_LEVEL=medium`
   - `GEMINI_TRANSCRIBE_MODEL=gemini-3.5-transcribe`
   - `GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts`
3. In Firebase Authentication Console (`sikshavoice-ai`), add your `*.vercel.app` (and custom) domain under **Authentication → Settings → Authorized domains** so Google and Apple Sign-In popups work on your live Vercel URL.
4. Deploy! Re-run `VITE_API_BASE_URL=https://your-app.vercel.app npm run build:apk` and redeploy whenever you want newly downloaded APKs pre-configured with your production Vercel URL.

### Option B: Single Node Deployment (Render / Railway / Fly.io / Cloud Run)
1. Set environment variables (`NODE_ENV=production`, `STORAGE_DRIVER=supabase`, `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `FIREBASE_PROJECT_ID`, `CLIENT_ORIGIN`).
2. Build command: `npm run install:all && npm run build`
3. Start command: `npm run start`

### Option C: Firebase Hosting (Frontend PWA) + Node Backend
1. Configure `VITE_API_BASE_URL=https://your-api-domain.example` in `web/.env` and run `npm run build:web`.
2. Copy `.firebaserc.example` to `.firebaserc` with your Firebase project ID.
3. Deploy static PWA + service worker headers via:
   ```bash
   npx -y firebase-tools@latest deploy --only hosting
   ```
