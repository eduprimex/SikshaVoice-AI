import type { SupportedLanguage } from '../language/detector.js';

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface StudentContext {
  name?: string;
  learningLevel?: string;
  educationBoard?: string;
  learningInterests?: string[];
  preferredLanguage?: SupportedLanguage | 'auto';
}

export interface AiAskRequest {
  question: string;
  responseLanguage: SupportedLanguage;
  detectedLanguage: SupportedLanguage;
  history: ConversationTurn[];
  previousInteractionId?: string;
  student?: StudentContext;
  mode?: 'tutor' | 'simplify' | 'example' | 'practice' | 'summarize' | 'homework';
}

export interface AiAskResponse {
  answer: string;
  provider: string;
  model: string;
  interactionId?: string;
  usedFallback: boolean;
  fallbackReason?: string;
  responseLanguage: SupportedLanguage;
}

export interface AiTranscriptionResult {
  transcript: string;
  detectedLanguage: SupportedLanguage;
  provider: string;
  model: string;
}

export interface AiTtsResult {
  audioBase64: string;
  mimeType: string;
  provider: string;
  model: string;
  voice: string;
}

export type TeacherGenerationMode = 'explanation' | 'practice_questions' | 'lesson_plan' | 'summary';

export interface TeacherGenerateRequest {
  topic: string;
  subject: string;
  gradeLevel: string;
  language: SupportedLanguage;
  mode: TeacherGenerationMode;
  additionalNotes?: string;
}

export class AiProviderError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly provider: string;
  public readonly retryable: boolean;

  constructor(
    message: string,
    opts: { code: string; statusCode?: number; provider: string; retryable?: boolean },
  ) {
    super(message);
    this.name = 'AiProviderError';
    this.code = opts.code;
    this.statusCode = opts.statusCode ?? 502;
    this.provider = opts.provider;
    this.retryable = opts.retryable ?? true;
  }
}
