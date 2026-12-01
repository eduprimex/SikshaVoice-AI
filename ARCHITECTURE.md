# SikshaVoice AI — Technical Architecture

This document provides a technical deep-dive into **SikshaVoice AI** for reviewers, contributors, and judges.

---

## 1. Design Principles

1. **Voice-First & Multilingual by Default:** Every interaction is designed around spoken Hindi, Hinglish, and Simple English with automatic code-switching detection and neural speech synthesis.
2. **Zero-Friction Access:** Learners enter the workspace immediately without mandatory login walls. Device/browser sessions are isolated via a validated `x-workspace-id` header.
3. **Honest AI & Provider Resilience:** The AI layer never fabricates mock answers when keys are missing; it returns structured `503` responses (`AI_NOT_CONFIGURED`) or transparently fails over to a secondary OpenAI-compatible provider.
4. **Single-Codebase Multi-Platform Delivery:** One Express + React/Vite codebase powers the web app, installable Workbox PWA, Vercel serverless deployment, and Capacitor Android APK (`in.sikshavoice.app`).

---

## 2. Request & Data Flow

```mermaid
sequenceDiagram
    actor Learner
    participant Web as React PWA / Android APK
    participant API as Express API (/api/*)
    participant Lang as Language Detector
    participant Orch as AI Orchestrator
    participant Store as Storage (SQLite / Supabase)

    Learner->>Web: Speaks or types question (hi / en / hinglish)
    Web->>API: POST /api/ai/ask (x-workspace-id)
    API->>Store: ensureWorkspaceUser(guest_<workspaceId>)
    API->>Lang: detectLanguage(question, preferredLanguage, convLang)
    Lang-->>API: { detected, responseLanguage, bcp47 }
    API->>Store: Save user message & load conversation history
    API->>Orch: ask({ question, history, mode, student })
    Orch->>Orch: Try Gemini 4 Hydrogen -> fallback on error
    Orch-->>API: { answer, provider, model, usedFallback }
    API->>Store: Save assistant message & record activity
    API-->>Web: JSON response + detected/response language
    Web-->>Learner: Render answer + optional Gemini 3.8 TTS audio
```

---

## 3. Core Subsystems

### 3.1 Workspace Isolation (`server/src/middleware/auth.ts`)
- Reads `x-workspace-id` validated against `^[a-zA-Z0-9_-]{8,64}$` (falling back to `default-workspace` if absent).
- Maps each workspace to `guest_<workspaceId>` via `store.ensureWorkspaceUser(...)`.
- Legacy sign-in endpoints (`/register`, `/login`, `/recover`, `/reset`, `/firebase/session`, `/logout`) return `HTTP 410 Gone` (`LOGIN_REMOVED`).

### 3.2 Language & Code-Switching Detector (`server/src/services/language/detector.ts`)
- Detects **Devanagari Hindi** (`hi`, `hi-IN`), **Hinglish** (`hinglish`), and **English** (`en`).
- Honors explicit inline language instructions (e.g., *"Newton law ko Hindi mein samjhao"* -> `hi`, *"Explain in simple English"* -> `en`).
- Preserves the user's or conversation's preferred language on short ambiguous follow-ups (e.g., *"More examples"*).

### 3.3 AI Orchestrator (`server/src/services/ai/orchestrator.ts`)
- **Primary LLM:** Google Gemini (`@google/genai` Interactions API) using `gemini-4-hydrogen` (`GEMINI_THINKING_LEVEL=medium`).
- **Secondary LLM Fallback:** OpenAI-compatible `/chat/completions` adapter (`fallbackProvider.ts`), activated automatically when `FALLBACK_AI_ENABLED=true` and the primary provider fails.
- **Speech-to-Text (`POST /api/ai/transcribe`):** Optional Wispr Flow Developer STT (`wisprFlowProvider.ts`) with automatic fallback to `gemini-3.5-transcribe`.
- **Text-to-Speech (`POST /api/ai/tts`):** Neural voice synthesis via `gemini-3.8-flash-lite-tts`.

### 3.4 Dual Storage Abstraction (`server/src/services/storage/`)
- `index.ts` dynamically selects `SqliteStore` (Node 24 built-in `node:sqlite`) or `SupabaseStore` (`@supabase/supabase-js` + PostgreSQL RLS in `supabase/migrations/001_initial_schema.sql`).
- `SqliteStore` is dynamically imported only when `STORAGE_DRIVER !== 'supabase'`, keeping Vercel serverless bundles lightweight and compatible.

### 3.5 PWA & Capacitor Android (`web/` & `android/`)
- `vite-plugin-pwa` generates `manifest.webmanifest`, `sw.js`, and precaches app assets while excluding `/downloads/*.apk` from Workbox navigation fallbacks.
- `scripts/build-apk.mjs` builds `web/dist`, syncs Capacitor (`in.sikshavoice.app`), and compiles `web/public/downloads/SikshaVoice-AI.apk`.
