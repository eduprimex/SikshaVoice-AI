import type { LanguagePreference, SupportedLanguage } from '../language/detector.js';

export type AccountRole = 'student' | 'teacher';
export type InteractionMode = 'voice' | 'text' | 'both';

export class StorageAuthError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 400, code = 'AUTH_ERROR') {
    super(message);
    this.name = 'StorageAuthError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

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

export interface ContactSubmissionInput {
  name: string;
  email: string;
  role: string;
  subject: string;
  message: string;
}

export interface StorageStore {
  readonly driverName: 'sqlite' | 'supabase';
  init(): Promise<void>;

  // Workspace & Auth
  ensureWorkspaceUser(input: {
    id: string;
    email: string;
    name?: string;
    accountRole?: AccountRole;
  }): Promise<UserProfile>;
  upsertOAuthUser(input: {
    id: string;
    email: string;
    name: string;
    accountRole?: AccountRole;
  }): Promise<UserProfile>;
  revokeRawToken(token: string, expiresAtSec: number): Promise<void>;
  isRawTokenRevoked(token: string): Promise<boolean>;
  register(input: { name: string; email: string; password: string; accountRole?: AccountRole }): Promise<AuthSession>;
  login(input: { email: string; password: string }): Promise<AuthSession>;
  verifyAccessToken(token: string): Promise<UserProfile | null>;
  logout(token: string): Promise<void>;
  requestPasswordReset(email: string, redirectTo?: string): Promise<{ message: string; resetTokenForDev?: string }>;
  completePasswordReset(token: string, newPassword: string): Promise<void>;
  updateProfile(
    userId: string,
    token: string,
    updates: Partial<
      Pick<
        UserProfile,
        | 'name'
        | 'preferredLanguage'
        | 'learningLevel'
        | 'educationBoard'
        | 'learningInterests'
        | 'preferredMode'
        | 'accountRole'
        | 'onboardingCompleted'
      >
    >,
  ): Promise<UserProfile>;

  // Conversations & Messages
  listConversations(userId: string, token?: string): Promise<ConversationRecord[]>;
  getConversation(userId: string, conversationId: string, token?: string): Promise<{
    conversation: ConversationRecord;
    messages: MessageRecord[];
  } | null>;
  createConversation(
    userId: string,
    input: { title: string; language: LanguagePreference },
    token?: string,
  ): Promise<ConversationRecord>;
  updateConversationMeta(
    userId: string,
    conversationId: string,
    updates: { title?: string; language?: LanguagePreference; lastInteractionId?: string | null },
    token?: string,
  ): Promise<void>;
  addMessage(
    userId: string,
    input: {
      conversationId: string;
      role: 'user' | 'assistant' | 'system';
      content: string;
      language: SupportedLanguage;
      modelUsed?: string | null;
      providerUsed?: string | null;
    },
    token?: string,
  ): Promise<MessageRecord>;
  deleteConversation(userId: string, conversationId: string, token?: string): Promise<boolean>;
  deleteAllConversations(userId: string, token?: string): Promise<number>;

  // Saved Learning
  listSavedLearning(userId: string, token?: string): Promise<SavedLearningRecord[]>;
  createSavedLearning(
    userId: string,
    input: { title: string; content: string; language: SupportedLanguage; topic: string },
    token?: string,
  ): Promise<SavedLearningRecord>;
  deleteSavedLearning(userId: string, id: string, token?: string): Promise<boolean>;

  // Learning Activity
  listLearningActivity(userId: string, limit?: number, token?: string): Promise<LearningActivityRecord[]>;
  recordLearningActivity(
    userId: string,
    activityType: string,
    activityData: Record<string, unknown>,
    token?: string,
  ): Promise<LearningActivityRecord>;

  // Teacher Resources
  listTeacherResources(userId: string, token?: string): Promise<TeacherResourceRecord[]>;
  createTeacherResource(
    userId: string,
    input: {
      title: string;
      subject: string;
      gradeLevel: string;
      language: SupportedLanguage;
      resourceType: 'explanation' | 'practice_questions' | 'lesson_plan' | 'summary';
      content: string;
      isShared: boolean;
    },
    token?: string,
  ): Promise<TeacherResourceRecord>;
  deleteTeacherResource(userId: string, id: string, token?: string): Promise<boolean>;

  // Contact
  saveContactMessage(input: ContactSubmissionInput): Promise<{ id: string; createdAt: string }>;
}
