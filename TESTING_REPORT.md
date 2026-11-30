# SikshaVoice AI — Testing & Verification Report

**Date:** November 30, 2026  
**Environment:** Windows · Node.js `v24.21.0` · npm `12.2.3` · Supabase Cloud (`kmqnqqeydcjifailihpu.supabase.co`, `STORAGE_DRIVER=supabase`) · Firebase Auth (`sikshavoice-ai`, Google & Apple only) · Gemini (`gemini-4-hydrogen`, `gemini-3.5-transcribe`, `gemini-3.8-flash-lite-tts`)

---

## 1. Automated Test Suite & Production Build (Executed After Final Edit)

Commands executed after the final code edit:
```bash
node scripts/build-apk.mjs; npm test; npm run build:server
```

Exit status: **`0` (All checks passed)**

### Backend Tests (`tsx --test src/tests/*.test.ts`) — **8 / 8 Passed** (`2,875.82 ms`)

| Test Suite | Test Case | Status | Verified Behavior |
|---|---|---|---|
| `detector.test.ts` | Hinglish code-switching detection | PASS | `"Mujhe photosynthesis samjhao."` and `"Isko aur easy language mein explain karo."` resolve to `hinglish`. |
| `detector.test.ts` | Simple English preservation | PASS | `"Explain photosynthesis in simple English."` resolves to `en` even when profile preference is `hinglish`. |
| `detector.test.ts` | Devanagari Hindi detection | PASS | `"प्रकाश संश्लेषण क्या होता है? सरल शब्दों में बताओ।"` resolves to `hi` (`bcp47: hi-IN`). |
| `detector.test.ts` | Short follow-up preference retention | PASS | Ambiguous follow-up `"More examples"` preserves user preference (`hi`). |
| `detector.test.ts` | Explicit inline language request | PASS | `"Newton law ko Hindi mein samjhao"` routes response to `hi`. |
| `ai-orchestrator.test.ts` | Missing API keys without fabrication | PASS | Throws `AiProviderError` (`AI_NOT_CONFIGURED`, `HTTP 503`) rather than inventing fake AI output. |
| `ai-orchestrator.test.ts` | Secondary fallback routing | PASS | When primary Gemini call throws `GEMINI_RATE_LIMIT`, orchestrator calls local HTTP OpenAI-compatible fallback endpoint and returns `usedFallback: true` with `fallbackReason`. |
| `api-e2e.test.ts` | Full API E2E workflow | PASS | Verified `/api/health`, `410` rejection on legacy password endpoints, `403` rejection on non-Google/non-Apple Firebase tokens, Google & Apple Firebase session initialization, onboarding profile patch, empty dashboard zero stats, saved learning CRUD, conversation CRUD, teacher resource CRUD, `/api/contact`, and token revocation on logout. |

### TypeScript Compilation & PWA Production Bundle

- `npm --prefix web run typecheck` (`tsc --noEmit`): **0 errors**
- `npm --prefix server run build` (`tsc -p tsconfig.json`): **0 errors**
- `npm --prefix web run build` (`tsc -b && vite build`): **Built in 6.33s** (`1,697` modules transformed, `dist/manifest.webmanifest` `0.70 kB`, `dist/sw.js`, `dist/workbox-c121765f.js`, `24` precached entries totaling `928.22 KiB`; `.apk` excluded from Workbox precache and SW navigation fallback via `/^\/downloads\//`).

## 2. Live Browser QA Verification (`http://localhost:4000`)

Executed via headless Chromium across Desktop (`1280x800`) and Mobile (`390x844`) viewports:

- **Firebase Google & Apple-Only Auth UI (`/login`, `/register`, `/forgot-password`):**
  - Confirmed `/login` and `/register` display **only** Student/Teacher role selection, **Sign in with Google**, and **Sign in with Apple** (`0` email, password, or phone form inputs) with zero console errors.
  - Confirmed `/forgot-password` redirects cleanly to `/login`.
  - *(Note: External Google/Apple OAuth popups require interactive user sign-in and Firebase Console provider enablement + `localhost` in Authorized Domains.)*

- **Public Pages (`/`, `/about`, `/features`, `/how-it-works`, `/students`, `/teachers`, `/privacy`, `/contact`):** All rendered cleanly with **0 console/page errors**.
- **Landing Page Interactions:** Verified `"Education Without Language Barriers."` hero, `"Start Learning"` and `"Try Voice Assistant"` buttons, Interactive Voice Conversation Preview tabs (`Hinglish`, `हिन्दी`, `Simple English`), FAQ accordion toggle, and light/dark theme switching.
- **Contact Form (`/contact`):** Submitted real inquiry (`POST /api/contact` -> `HTTP 201`) and observed `"Message Received"` confirmation.
- **Guest Voice Sandbox (`/try`):** Verified microphone CTA, waveform visualizer, language selector, and honest `HTTP 503` configuration notice preserving the student's question when `GEMINI_API_KEY` is absent.
- **Authentication, Onboarding & Workspace (`/register`, `/dashboard`, `/assistant`, `/history`, `/saved`, `/teacher-studio`, `/profile`):**
  - Registered new account (`HTTP 201`), completed first-login onboarding (`PATCH /api/auth/profile` -> `HTTP 200`), and verified genuine zero-state counts (`0` conversations, `0` questions, `0` saved, `1` today activity for onboarding).
  - Verified mobile `390x844` layout had zero horizontal overflow (`375.2px` content width), bottom mobile app navigation bar, and `96x96` touch-friendly mic CTA.
  - Verified `/manifest.webmanifest` returned `HTTP 200` with `display: "standalone"` and 3 generated PNG icons.

---

## 3. Live Gemini AI, Voice Input & Neural TTS Verification (Post-Key Configuration)

- **Gemini 4 Hydrogen (`gemini-4-hydrogen` via `@google/genai` Interactions API):**
  - Verified live text & multi-turn multilingual tutoring across **Hinglish** (`"Mujhe photosynthesis samjhao."`), **Simple English** (`"Explain photosynthesis in simple English."`), and **Devanagari Hindi** (`"न्यूटन का पहला नियम सरल हिन्दी में बताओ।"`), returning HTTP `200` on `POST /api/ai/ask` with zero console errors.
- **Gemini 3.8 Flash-Lite TTS (`gemini-3.8-flash-lite-tts`):**
  - Verified live `POST /api/ai/tts` returning `200 OK` (`audio/wav`, `212,668` bytes in standalone check and live playback across Hinglish, English, and Hindi turns in `http://localhost:4000/try`).
- **Gemini 3.5 Transcribe (`gemini-3.5-transcribe`):**
  - Verified live audio transcription converting Hindi speech WAV audio back into Devanagari transcript (`"नमस्ते। शिक्षा वॉइस एआई आपका स्वागत करता है।"`).
- **Wispr Flow Endpoint Inspection (`https://api.wisprflow.ai/connect/mcp`):**
  - Verified live endpoint returns `405 Method Not Allowed` on `HEAD` and `401 Unauthorized` (`www-authenticate: Bearer resource_metadata="https://api.wisprflow.ai/.well-known/oauth-protected-resource"`) on `POST` — confirming it is Wispr Flow's OAuth-protected read-only MCP server for meeting/scratchpad notes rather than a raw audio STT/TTS endpoint. Added optional `WisprFlowSttProvider` (`server/src/services/ai/wisprFlowProvider.ts`) for developer API credentials (`WISPR_FLOW_API_URL` / `WISPR_FLOW_API_KEY` from `platform.wisprflow.ai`) with automatic fallback to `gemini-3.5-transcribe`.

## 4. Live Supabase Cloud Database & Security Verification (`kmqnqqeydcjifailihpu.supabase.co`)

- **Schema & Tables Verified:** Confirmed all 8 tables (`users`, `revoked_tokens`, `conversations`, `messages`, `saved_learning`, `learning_activity`, `teacher_resources`, `contact_messages`) are live in `public`.
- **RLS & `anon` Lockout Verified:** Direct client queries using `SUPABASE_PUBLISHABLE_KEY` (`anon` role) returned PostgreSQL `42501 permission denied` across every table (`users`, `conversations`, `messages`, `saved_learning`, `learning_activity`, `teacher_resources`, `contact_messages`).
- **Live Server-Side CRUD Round-Trip Verified:** Executed `SupabaseStore` create/update/read/cascade-cleanup across `users` (Firebase `text` UID), `conversations`, `messages`, `saved_learning`, and `learning_activity`, then removed the test user cleanly.

## 5. Vercel Deployment Readiness & Native Android APK (`SikshaVoice-AI.apk`) Verification

- **Vercel Serverless Express Entrypoint (`api/index.mjs` + `vercel.json`):**
  - Verified `api/index.mjs` imports `createApp` cleanly from `../server/dist/app.js` in Node ESM (`VERCEL_ENTRYPOINT_FN: function`).
  - Configured `vercel.json` with `installCommand` (`npm install && npm run install:all`), `buildCommand` (`npm run build`), `outputDirectory` (`web/dist`), `api/index.mjs` `maxDuration: 60` + `excludeFiles` (`{android/**,web/**,**/*.apk}`), `/api/(.*)` -> `/api/index` rewrite, `/downloads/(.*\.apk)` attachment MIME headers (`application/vnd.android.package-archive`), and Workbox `/^\/downloads\//` fallback exclusion.
  - Refactored `server/src/services/storage/index.ts` to dynamically import `sqliteStore.js` only when `STORAGE_DRIVER !== 'supabase'` so Vercel serverless deployments do not import `node:sqlite`.
- **Compiled Signed Debug Android APK (`scripts/build-apk.mjs`):**
  - Generated Capacitor Android project (`in.sikshavoice.app`, `capacitor.config.json`), configured `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, and `INTERNET` permissions in `android/app/src/main/AndroidManifest.xml`, and generated mipmap launcher icons from the SikshaVoice AI logo.
  - Built signed debug APK via Gradle `8.11.1` + Android SDK Build-Tools `34.0.0` (`BUILD SUCCESSFUL`), verifying ZIP/APK magic bytes (`PK`) and producing `web/public/downloads/SikshaVoice-AI.apk` and `web/dist/downloads/SikshaVoice-AI.apk` (`4,747,956` bytes, `version: "1.0.0"`).
  - Verified live Express header response (`HEAD /downloads/SikshaVoice-AI.apk`): `HTTP 200`, `Content-Type: application/vnd.android.package-archive`, `Content-Disposition: attachment; filename="SikshaVoice-AI.apk"`, `Content-Length: 4747956`.
- **Cross-Viewport Browser Install Flow Verification (`http://localhost:4000`):**
  - Verified mobile `390x844` drawer (`"Download Android App (.apk)"`) and desktop `1280x800` navbar/hero `"Install App"` triggers open the `"Install SikshaVoice AI"` modal with `"Download Android App (.apk) (4.5 MB)"` (`/downloads/SikshaVoice-AI.apk`), 3-step install instructions, `"Instant Web App (PWA)"` option, zero horizontal overflow, and zero console/page errors.

## 6. Remaining User Deployment / Optional Actions

1. **Deploy Live to Vercel:** Connect this repo in Vercel (or sign into `vercel` CLI via `npx vercel deploy --prod`), add your production environment variables (`STORAGE_DRIVER=supabase`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`, `FIREBASE_PROJECT_ID=sikshavoice-ai`, `GEMINI_API_KEY`, etc.), and add your `*.vercel.app` domain to Firebase **Authentication → Settings → Authorized domains**.
2. **Optional APK Production Server URL & Release Signing:** Set `VITE_API_BASE_URL=https://your-app.vercel.app` and re-run `npm run build:apk` (or update the Server URL inside **Profile & Settings → Android App (.apk) & Backend Endpoint**) so mobile APK builds connect to your live Vercel backend; configure a release keystore in `android/app/build.gradle` before publishing to Google Play.
3. **Wispr Flow Developer STT API (Optional):** Populate `WISPR_FLOW_API_URL` and `WISPR_FLOW_API_KEY` from `platform.wisprflow.ai` if you wish to route server-side STT through Wispr Flow ahead of `gemini-3.5-transcribe`.
