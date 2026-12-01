# Security Policy

## Architectural Security Controls

SikshaVoice AI is designed with defense-in-depth for student and educator data:

1. **Strict Server-Side Secret Isolation**
   - `GEMINI_API_KEY`, `SUPABASE_SECRET_KEY`, `FALLBACK_AI_API_KEY`, and `WISPR_FLOW_API_KEY` are never bundled into the frontend (`web/`) or exposed via `VITE_*` variables.
   - All LLM inference, speech transcription, and neural TTS requests are proxied through `/api/ai/*`.

2. **Input Validation & HTTP Hardening**
   - Every API endpoint validates request bodies using **Zod** schemas (`server/src/routes/`).
   - Express is hardened with **Helmet** security headers and origin-checked **CORS**.
   - **Rate Limiting** (`express-rate-limit`) protects `/api/*` and `/api/ai/*` from abuse.

3. **Database & Row-Level Security (RLS)**
   - In cloud mode (`STORAGE_DRIVER=supabase`), PostgreSQL tables in `supabase/migrations/001_initial_schema.sql` enforce Row-Level Security so unauthenticated `anon` key queries are denied (`42501 permission denied`).
   - Workspace isolation scopes guest/device workspaces via validated `x-workspace-id` headers (`^[a-zA-Z0-9_-]{8,64}$`).

4. **Honest Error Handling**
   - When AI providers are unconfigured or unavailable, the backend returns structured `503` errors (`AI_NOT_CONFIGURED` / `AI_PROVIDER_ERROR`) and never fabricates mock AI answers.

## Reporting a Vulnerability

Please do not open public issues for sensitive security vulnerabilities. Contact the maintainer directly via GitHub or the project contact channels with reproduction details.
