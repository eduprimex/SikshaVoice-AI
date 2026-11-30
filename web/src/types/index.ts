export type SupportedLanguage = 'hi' | 'en' | 'hinglish';
export type LanguagePreference = SupportedLanguage | 'auto';
export type AccountRole = 'student' | 'teacher';
export type InteractionMode = 'voice' | 'text' | 'both';
export type AssistantMode = 'tutor' | 'simplify' | 'example' | 'practice' | 'summarize' | 'homework';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  preferredLanguage: LanguagePreference;
  learningLevel: string;
  educationBoard: string;
  learningInterests: string[];
  preferredMode: InteractionMode;
  accountRole: AccountRole;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  user: UserProfile;
}

export interface ConversationRecord {
  id: string;
  userId: string;
  title: string;
  language: LanguagePreference;
  lastInteractionId?: string | null;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
  lastMessagePreview?: string;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  language: SupportedLanguage;
  modelUsed?: string | null;
  providerUsed?: string | null;
  createdAt: string;
}

export interface SavedLearningRecord {
  id: string;
  userId: string;
  title: string;
  content: string;
  language: SupportedLanguage;
  topic: string;
  createdAt: string;
}

export interface LearningActivityRecord {
  id: string;
  userId: string;
  activityType: string;
  activityData: Record<string, unknown>;
  createdAt: string;
}

export interface RecommendedTopic {
  topic: string;
  subject: string;
  promptHi: string;
  promptEn: string;
  promptHinglish: string;
}

export interface DashboardResponse {
  stats: {
    conversationsCount: number;
    savedCount: number;
    questionsAskedCount: number;
    todayActivityCount: number;
  };
  recentConversations: ConversationRecord[];
  savedExplanations: SavedLearningRecord[];
  recentActivity: LearningActivityRecord[];
  recommended: {
    levelLabel: string;
    items: RecommendedTopic[];
  };
}

export interface TeacherResourceRecord {
  id: string;
  userId: string;
  authorName?: string;
  title: string;
  subject: string;
  gradeLevel: string;
  language: SupportedLanguage;
  resourceType: 'explanation' | 'practice_questions' | 'lesson_plan' | 'summary';
  content: string;
  isShared: boolean;
  createdAt: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  storageDriver: 'sqlite' | 'supabase';
  ai: {
    primaryConfigured: boolean;
    primaryProvider: string;
    primaryModel: string;
    transcribeModel: string;
    ttsModel: string;
    fallbackConfigured: boolean;
    fallbackProvider: string;
    fallbackModel: string;
  };
  timestamp: string;
}

export interface AskResponse {
  conversationId: string | null;
  userMessageId: string | null;
  assistantMessageId: string | null;
  answer: string;
  detectedLanguage: SupportedLanguage;
  responseLanguage: SupportedLanguage;
  bcp47: string;
  provider: string;
  model: string;
  usedFallback: boolean;
  fallbackReason?: string;
}
