import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..', '..');
const repoRoot = path.resolve(serverRoot, '..');

// Load root .env first, then server/.env if present (non-overwriting for already set env vars)
for (const envPath of [path.join(repoRoot, '.env'), path.join(serverRoot, '.env')]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

export type ThinkingLevel = 'low' | 'medium' | 'high' | 'xhigh';
export type StorageDriver = 'supabase' | 'sqlite';

function parseThinkingLevel(value: string | undefined): ThinkingLevel {
  const normalized = (value || 'medium').toLowerCase().trim();
  if (normalized === 'low' || normalized === 'medium' || normalized === 'high' || normalized === 'xhigh') {
    return normalized;
  }
  return 'medium';
}

function resolveStorageDriver(): StorageDriver {
  const requested = (process.env.STORAGE_DRIVER || 'auto').toLowerCase().trim();
  const hasSupabase = Boolean(
    process.env.SUPABASE_URL?.trim() &&
      (process.env.SUPABASE_SECRET_KEY?.trim() ||
        process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
        process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
        process.env.SUPABASE_ANON_KEY?.trim()),
  );

  if (requested === 'supabase') {
    if (!hasSupabase) {
      console.warn(
        '[config] STORAGE_DRIVER=supabase requested, but SUPABASE_URL or Supabase key is missing. Falling back to local SQLite.',
      );
      return 'sqlite';
    }
    return 'supabase';
  }
  if (requested === 'sqlite') {
    return 'sqlite';
  }
  return hasSupabase ? 'supabase' : 'sqlite';
}

export interface AppConfig {
  port: number;
  nodeEnv: string;
  clientOrigin: string;
  jwtSecret: string;
  firebaseProjectId: string;
  storageDriver: StorageDriver;
  sqliteDbPath: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  supabaseJwksUrl: string;
  geminiApiKey: string;
  geminiModel: string;
  geminiThinkingLevel: ThinkingLevel;
  geminiTranscribeModel: string;
  geminiTtsModel: string;
  geminiTtsVoice: string;
  wisprFlowMcpUrl: string;
  wisprFlowApiUrl: string;
  wisprFlowApiKey: string;
  fallbackAiEnabled: boolean;
  fallbackAiBaseUrl: string;
  fallbackAiApiKey: string;
  fallbackAiModel: string;
  fallbackAiProviderName: string;
  repoRoot: string;
  webDistDir: string;
}

export function loadConfig(): AppConfig {
  const storageDriver = resolveStorageDriver();
  const fallbackBaseUrl = (process.env.FALLBACK_AI_BASE_URL || '').trim();
  const fallbackModel = (process.env.FALLBACK_AI_MODEL || '').trim();
  const fallbackEnabledFlag = (process.env.FALLBACK_AI_ENABLED || 'false').toLowerCase() === 'true';

  return {
    port: Number(process.env.PORT || 4000),
    nodeEnv: process.env.NODE_ENV || 'development',
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    jwtSecret:
      process.env.JWT_SECRET?.trim() ||
      'sikshavoice-dev-secret-change-in-production-min-32-chars',
    firebaseProjectId: (process.env.FIREBASE_PROJECT_ID || 'sikshavoice-ai').trim(),
    storageDriver,
    sqliteDbPath: process.env.SQLITE_DB_PATH?.trim() || path.join(serverRoot, 'data', 'sikshavoice.db'),
    supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
    supabaseAnonKey: (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim(),
    supabaseServiceRoleKey: (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
    supabaseJwksUrl: (process.env.SUPABASE_JWKS_URL || '').trim(),
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-4-hydrogen').trim(),
    geminiThinkingLevel: parseThinkingLevel(process.env.GEMINI_THINKING_LEVEL),
    geminiTranscribeModel: (process.env.GEMINI_TRANSCRIBE_MODEL || 'gemini-3.5-transcribe').trim(),
    geminiTtsModel: (process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts').trim(),
    geminiTtsVoice: (process.env.GEMINI_TTS_VOICE || 'Kore').trim(),
    wisprFlowMcpUrl: (process.env.WISPR_FLOW_MCP_URL || 'https://api.wisprflow.ai/connect/mcp').trim(),
    wisprFlowApiUrl: (process.env.WISPR_FLOW_API_URL || '').trim().replace(/\/+$/, ''),
    wisprFlowApiKey: (process.env.WISPR_FLOW_API_KEY || '').trim(),
    fallbackAiEnabled: fallbackEnabledFlag && Boolean(fallbackBaseUrl && fallbackModel),
    fallbackAiBaseUrl: fallbackBaseUrl.replace(/\/+$/, ''),
    fallbackAiApiKey: (process.env.FALLBACK_AI_API_KEY || '').trim(),
    fallbackAiModel: fallbackModel,
    fallbackAiProviderName: (process.env.FALLBACK_AI_PROVIDER_NAME || 'Secondary Compatible LLM').trim(),
    repoRoot,
    webDistDir: path.join(repoRoot, 'web', 'dist'),
  };
}

export const config = loadConfig();
