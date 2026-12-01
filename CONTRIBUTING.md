# Contributing to SikshaVoice AI

Thank you for your interest in contributing to **SikshaVoice AI** — a voice-first multilingual educational platform built for Bharat.

## Development Workflow

1. **Fork & Clone**
   ```bash
   git clone https://github.com/eduprimex/SikshaVoice-AI.git
   cd SikshaVoice-AI
   ```

2. **Install Dependencies**
   ```bash
   npm install
   npm run install:all
   ```

3. **Configure Environment**
   ```bash
   cp .env.example .env
   ```
   - Add your `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) to enable live AI responses, transcription, and neural TTS.
   - Local development works out of the box with `STORAGE_DRIVER=auto` (uses built-in `node:sqlite` in `server/data/sikshavoice.db`).

4. **Run Locally**
   ```bash
   npm run dev
   ```
   - Web PWA: `http://localhost:5173`
   - Express API: `http://localhost:4000`

5. **Run Tests & Build Before Submitting**
   ```bash
   npm test
   npm run build
   ```

## Guidelines
- Keep all API keys (`GEMINI_API_KEY`, `SUPABASE_SECRET_KEY`, `FALLBACK_AI_API_KEY`) strictly on the backend (`server/`). Never expose secrets via `VITE_*` variables.
- Validate all incoming request payloads in `server/src/routes/` with **Zod** schemas.
- Preserve existing multilingual support across **Hindi (Devanagari)**, **Hinglish**, and **Simple English**.
- Ensure responsive behavior across mobile (`390px+`) and desktop viewports.
