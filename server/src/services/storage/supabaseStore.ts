import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config } from '../../config/env.js';
import type { LanguagePreference, SupportedLanguage } from '../language/detector.js';
import {
  StorageAuthError,
  type AccountRole,
  type AuthSession,
  type ContactSubmissionInput,
  type ConversationRecord,
  type InteractionMode,
  type LearningActivityRecord,
  type MessageRecord,
  type SavedLearningRecord,
  type StorageStore,
  type TeacherResourceRecord,
  type UserProfile,
} from './types.js';

/**
 * Supabase PostgreSQL persistence store.
 *
 * Security model:
 * - Backend verifies the user's Firebase Google/Apple ID token before calling store methods.
 * - Uses server-side SUPABASE_SECRET_KEY (never exposed to browser clients) with explicit
 *   per-user ownership predicates (`eq('user_id', userId)`) on every query and mutation.
 * - Direct browser Data API `anon` privileges are revoked via RLS + SQL migration.
 */
export class SupabaseStore implements StorageStore {
  public readonly driverName = 'supabase' as const;
  private db!: SupabaseClient;

  public async init(): Promise<void> {
    const key = config.supabaseServiceRoleKey || config.supabaseAnonKey;
    if (!config.supabaseUrl || !key) {
      throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY (or publishable key) are required.');
    }
    this.db = createClient(config.supabaseUrl, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  private mapProfile(row: Record<string, unknown>): UserProfile {
    return {
      id: String(row.id),
      name: String(row.name || ''),
      email: String(row.email || ''),
      preferredLanguage: String(row.preferred_language || 'hinglish') as LanguagePreference,
      learningLevel: String(row.learning_level || ''),
      educationBoard: String(row.education_board || ''),
      learningInterests: Array.isArray(row.learning_interests)
        ? row.learning_interests.map(String)
        : [],
      preferredMode: String(row.preferred_mode || 'voice') as InteractionMode,
      accountRole: String(row.account_role || 'student') as AccountRole,
      onboardingCompleted: Boolean(row.onboarding_completed),
      createdAt: String(row.created_at || new Date().toISOString()),
    };
  }

  public async ensureWorkspaceUser(input: {
    id: string;
    email: string;
    name?: string;
    accountRole?: AccountRole;
  }): Promise<UserProfile> {
    const { data: existing, error: readErr } = await this.db
      .from('users')
      .select('*')
      .eq('id', input.id)
      .maybeSingle();

    if (readErr) {
      throw new StorageAuthError(readErr.message, 500, 'SUPABASE_READ_ERROR');
    }
    if (existing) {
      return this.mapProfile(existing as Record<string, unknown>);
    }

    const email = input.email.trim().toLowerCase();
    const role: AccountRole = input.accountRole === 'teacher' ? 'teacher' : 'student';
    await this.db.from('users').upsert(
      {
        id: input.id,
        name: input.name?.trim() || 'Learner',
        email,
        account_role: role,
        onboarding_completed: true,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );

    const { data: created, error: fetchErr } = await this.db
      .from('users')
      .select('*')
      .eq('id', input.id)
      .single();

    if (fetchErr || !created) {
      throw new StorageAuthError(
        fetchErr?.message || 'Unable to initialize workspace profile in Supabase.',
        500,
        'PROFILE_ERROR',
      );
    }

    return this.mapProfile(created as Record<string, unknown>);
  }

  public async upsertOAuthUser(input: {
    id: string;
    email: string;
    name: string;
    accountRole?: AccountRole;
  }): Promise<UserProfile> {
    const email = input.email.trim().toLowerCase();

    const { data: existingById, error: readErr } = await this.db
      .from('users')
      .select('*')
      .eq('id', input.id)
      .maybeSingle();

    if (readErr) {
      throw new StorageAuthError(readErr.message, 500, 'SUPABASE_READ_ERROR');
    }

    if (existingById) {
      const profile = this.mapProfile(existingById as Record<string, unknown>);
      if (input.accountRole && profile.accountRole !== input.accountRole && !profile.onboardingCompleted) {
        const { data: updated, error: updErr } = await this.db
          .from('users')
          .update({ account_role: input.accountRole, updated_at: new Date().toISOString() })
          .eq('id', input.id)
          .select('*')
          .single();
        if (!updErr && updated) {
          return this.mapProfile(updated as Record<string, unknown>);
        }
      }
      return profile;
    }

    const { data: existingByEmail } = await this.db
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle();

    if (existingByEmail) {
      return this.mapProfile(existingByEmail as Record<string, unknown>);
    }

    const role: AccountRole = input.accountRole === 'teacher' ? 'teacher' : 'student';
    const { data: created, error: insertErr } = await this.db
      .from('users')
      .insert({
        id: input.id,
        name: input.name.trim() || 'Learner',
        email,
        account_role: role,
        onboarding_completed: false,
      })
      .select('*')
      .single();

    if (insertErr || !created) {
      throw new StorageAuthError(insertErr?.message || 'Unable to save user profile in Supabase.', 500, 'PROFILE_ERROR');
    }

    return this.mapProfile(created as Record<string, unknown>);
  }

  public async revokeRawToken(token: string, expiresAtSec: number): Promise<void> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await this.db
      .from('revoked_tokens')
      .upsert({ token_hash: tokenHash, expires_at: expiresAtSec }, { onConflict: 'token_hash' });
  }

  public async isRawTokenRevoked(token: string): Promise<boolean> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const { data } = await this.db
      .from('revoked_tokens')
      .select('token_hash')
      .eq('token_hash', tokenHash)
      .maybeSingle();
    return Boolean(data);
  }

  // Legacy password auth methods are disabled when Firebase Auth is active
  public async register(): Promise<AuthSession> {
    throw new StorageAuthError('Use Firebase Google or Apple sign-in.', 410, 'OAUTH_ONLY_AUTH');
  }

  public async login(): Promise<AuthSession> {
    throw new StorageAuthError('Use Firebase Google or Apple sign-in.', 410, 'OAUTH_ONLY_AUTH');
  }

  public async verifyAccessToken(): Promise<UserProfile | null> {
    return null;
  }

  public async logout(): Promise<void> {
    // Handled via revokeRawToken + Firebase signOut
  }

  public async requestPasswordReset(): Promise<{ message: string }> {
    throw new StorageAuthError('Password recovery is disabled for Google/Apple sign-in.', 410, 'OAUTH_ONLY_AUTH');
  }

  public async completePasswordReset(): Promise<void> {
    throw new StorageAuthError('Password reset is disabled for Google/Apple sign-in.', 410, 'OAUTH_ONLY_AUTH');
  }

  public async updateProfile(
    userId: string,
    _token: string,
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
  ): Promise<UserProfile> {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.name !== undefined) payload.name = updates.name.trim();
    if (updates.preferredLanguage !== undefined) payload.preferred_language = updates.preferredLanguage;
    if (updates.learningLevel !== undefined) payload.learning_level = updates.learningLevel.trim();
    if (updates.educationBoard !== undefined) payload.education_board = updates.educationBoard.trim();
    if (updates.learningInterests !== undefined) payload.learning_interests = updates.learningInterests;
    if (updates.preferredMode !== undefined) payload.preferred_mode = updates.preferredMode;
    if (updates.accountRole !== undefined) payload.account_role = updates.accountRole;
    if (updates.onboardingCompleted !== undefined) payload.onboarding_completed = updates.onboardingCompleted;

    const { data, error } = await this.db
      .from('users')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw new StorageAuthError(error?.message || 'Unable to update profile.', 400, 'PROFILE_UPDATE_ERROR');
    }
    return this.mapProfile(data as Record<string, unknown>);
  }

  public async listConversations(userId: string): Promise<ConversationRecord[]> {
    const { data, error } = await this.db
      .from('conversations')
      .select('*, messages(count)')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);
    if (!data) return [];

    return data.map((row: Record<string, unknown>) => {
      const msgAgg = row.messages as Array<{ count?: number }> | undefined;
      return {
        id: String(row.id),
        userId: String(row.user_id),
        title: String(row.title),
        language: String(row.language) as LanguagePreference,
        lastInteractionId: row.last_interaction_id ? String(row.last_interaction_id) : null,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
        messageCount: msgAgg?.[0]?.count ?? 0,
      };
    });
  }

  public async getConversation(
    userId: string,
    conversationId: string,
  ): Promise<{ conversation: ConversationRecord; messages: MessageRecord[] } | null> {
    const { data: conv, error } = await this.db
      .from('conversations')
      .select('*')
      .eq('id', conversationId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!conv) return null;

    const { data: msgs, error: msgErr } = await this.db
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (msgErr) throw new Error(msgErr.message);

    return {
      conversation: {
        id: String(conv.id),
        userId: String(conv.user_id),
        title: String(conv.title),
        language: String(conv.language) as LanguagePreference,
        lastInteractionId: conv.last_interaction_id ? String(conv.last_interaction_id) : null,
        createdAt: String(conv.created_at),
        updatedAt: String(conv.updated_at),
      },
      messages: (msgs || []).map((m: Record<string, unknown>) => ({
        id: String(m.id),
        conversationId: String(m.conversation_id),
        userId: String(m.user_id),
        role: String(m.role) as 'user' | 'assistant' | 'system',
        content: String(m.content),
        language: String(m.language) as SupportedLanguage,
        modelUsed: m.model_used ? String(m.model_used) : null,
        providerUsed: m.provider_used ? String(m.provider_used) : null,
        createdAt: String(m.created_at),
      })),
    };
  }

  public async createConversation(
    userId: string,
    input: { title: string; language: LanguagePreference },
  ): Promise<ConversationRecord> {
    const { data, error } = await this.db
      .from('conversations')
      .insert({ user_id: userId, title: input.title, language: input.language })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to create conversation');
    }

    return {
      id: String(data.id),
      userId: String(data.user_id),
      title: String(data.title),
      language: String(data.language) as LanguagePreference,
      lastInteractionId: null,
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
      messageCount: 0,
    };
  }

  public async updateConversationMeta(
    userId: string,
    conversationId: string,
    updates: { title?: string; language?: LanguagePreference; lastInteractionId?: string | null },
  ): Promise<void> {
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (updates.title !== undefined) payload.title = updates.title;
    if (updates.language !== undefined) payload.language = updates.language;
    if (updates.lastInteractionId !== undefined) payload.last_interaction_id = updates.lastInteractionId;

    const { error } = await this.db
      .from('conversations')
      .update(payload)
      .eq('id', conversationId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  }

  public async addMessage(
    userId: string,
    input: {
      conversationId: string;
      role: 'user' | 'assistant' | 'system';
      content: string;
      language: SupportedLanguage;
      modelUsed?: string | null;
      providerUsed?: string | null;
    },
  ): Promise<MessageRecord> {
    const { data, error } = await this.db
      .from('messages')
      .insert({
        conversation_id: input.conversationId,
        user_id: userId,
        role: input.role,
        content: input.content,
        language: input.language,
        model_used: input.modelUsed ?? null,
        provider_used: input.providerUsed ?? null,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to persist message');
    }

    await this.db
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', input.conversationId)
      .eq('user_id', userId);

    return {
      id: String(data.id),
      conversationId: String(data.conversation_id),
      userId: String(data.user_id),
      role: String(data.role) as 'user' | 'assistant' | 'system',
      content: String(data.content),
      language: String(data.language) as SupportedLanguage,
      modelUsed: data.model_used ? String(data.model_used) : null,
      providerUsed: data.provider_used ? String(data.provider_used) : null,
      createdAt: String(data.created_at),
    };
  }

  public async deleteConversation(userId: string, conversationId: string): Promise<boolean> {
    const { error, count } = await this.db
      .from('conversations')
      .delete({ count: 'exact' })
      .eq('id', conversationId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return (count ?? 0) > 0;
  }

  public async deleteAllConversations(userId: string): Promise<number> {
    const { error, count } = await this.db
      .from('conversations')
      .delete({ count: 'exact' })
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return count ?? 0;
  }

  public async listSavedLearning(userId: string): Promise<SavedLearningRecord[]> {
    const { data, error } = await this.db
      .from('saved_learning')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data || []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      userId: String(r.user_id),
      title: String(r.title),
      content: String(r.content),
      language: String(r.language) as SupportedLanguage,
      topic: String(r.topic),
      createdAt: String(r.created_at),
    }));
  }

  public async createSavedLearning(
    userId: string,
    input: { title: string; content: string; language: SupportedLanguage; topic: string },
  ): Promise<SavedLearningRecord> {
    const { data, error } = await this.db
      .from('saved_learning')
      .insert({
        user_id: userId,
        title: input.title,
        content: input.content,
        language: input.language,
        topic: input.topic,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to save learning item');

    return {
      id: String(data.id),
      userId: String(data.user_id),
      title: String(data.title),
      content: String(data.content),
      language: String(data.language) as SupportedLanguage,
      topic: String(data.topic),
      createdAt: String(data.created_at),
    };
  }

  public async deleteSavedLearning(userId: string, id: string): Promise<boolean> {
    const { error, count } = await this.db
      .from('saved_learning')
      .delete({ count: 'exact' })
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return (count ?? 0) > 0;
  }

  public async listLearningActivity(userId: string, limit = 30): Promise<LearningActivityRecord[]> {
    const { data, error } = await this.db
      .from('learning_activity')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);

    return (data || []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      userId: String(r.user_id),
      activityType: String(r.activity_type),
      activityData: (r.activity_data as Record<string, unknown>) || {},
      createdAt: String(r.created_at),
    }));
  }

  public async recordLearningActivity(
    userId: string,
    activityType: string,
    activityData: Record<string, unknown>,
  ): Promise<LearningActivityRecord> {
    const { data, error } = await this.db
      .from('learning_activity')
      .insert({
        user_id: userId,
        activity_type: activityType,
        activity_data: activityData,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to record learning activity');
    return {
      id: String(data.id),
      userId: String(data.user_id),
      activityType: String(data.activity_type),
      activityData: (data.activity_data as Record<string, unknown>) || {},
      createdAt: String(data.created_at),
    };
  }

  public async listTeacherResources(userId: string): Promise<TeacherResourceRecord[]> {
    const { data, error } = await this.db
      .from('teacher_resources')
      .select('*, users(name)')
      .or(`user_id.eq.${userId},is_shared.eq.true`)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data || []).map((r: Record<string, unknown>) => {
      const authorObj = r.users as { name?: string } | null;
      return {
        id: String(r.id),
        userId: String(r.user_id),
        authorName: authorObj?.name || 'Educator',
        title: String(r.title),
        subject: String(r.subject),
        gradeLevel: String(r.grade_level),
        language: String(r.language) as SupportedLanguage,
        resourceType: String(r.resource_type) as TeacherResourceRecord['resourceType'],
        content: String(r.content),
        isShared: Boolean(r.is_shared),
        createdAt: String(r.created_at),
      };
    });
  }

  public async createTeacherResource(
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
  ): Promise<TeacherResourceRecord> {
    const { data, error } = await this.db
      .from('teacher_resources')
      .insert({
        user_id: userId,
        title: input.title,
        subject: input.subject,
        grade_level: input.gradeLevel,
        language: input.language,
        resource_type: input.resourceType,
        content: input.content,
        is_shared: input.isShared,
      })
      .select('*')
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to create teacher resource');
    return {
      id: String(data.id),
      userId: String(data.user_id),
      title: String(data.title),
      subject: String(data.subject),
      gradeLevel: String(data.grade_level),
      language: String(data.language) as SupportedLanguage,
      resourceType: String(data.resource_type) as TeacherResourceRecord['resourceType'],
      content: String(data.content),
      isShared: Boolean(data.is_shared),
      createdAt: String(data.created_at),
    };
  }

  public async deleteTeacherResource(userId: string, id: string): Promise<boolean> {
    const { error, count } = await this.db
      .from('teacher_resources')
      .delete({ count: 'exact' })
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return (count ?? 0) > 0;
  }

  public async saveContactMessage(input: ContactSubmissionInput): Promise<{ id: string; createdAt: string }> {
    const { data, error } = await this.db
      .from('contact_messages')
      .insert({
        name: input.name,
        email: input.email,
        role: input.role,
        subject: input.subject,
        message: input.message,
      })
      .select('id, created_at')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to submit contact form');
    }
    return { id: String(data.id), createdAt: String(data.created_at) };
  }
}
