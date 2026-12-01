import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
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

export { StorageAuthError };

interface SqliteUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  preferred_language: string;
  learning_level: string;
  education_board: string;
  learning_interests: string;
  preferred_mode: string;
  account_role: string;
  onboarding_completed: number;
  created_at: string;
}

export class SqliteStore implements StorageStore {
  public readonly driverName = 'sqlite' as const;
  private db!: DatabaseSync;
  private readonly dbPath: string;

  constructor(dbPath = config.sqliteDbPath) {
    this.dbPath = dbPath;
  }

  public async init(): Promise<void> {
    if (this.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        preferred_language TEXT NOT NULL DEFAULT 'hinglish',
        learning_level TEXT NOT NULL DEFAULT '',
        education_board TEXT NOT NULL DEFAULT '',
        learning_interests TEXT NOT NULL DEFAULT '[]',
        preferred_mode TEXT NOT NULL DEFAULT 'voice',
        account_role TEXT NOT NULL DEFAULT 'student',
        onboarding_completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS revoked_tokens (
        jti TEXT PRIMARY KEY,
        expires_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS password_resets (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'hinglish',
        last_interaction_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_conv_user ON conversations(user_id, updated_at DESC);

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'hinglish',
        model_used TEXT,
        provider_used TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_msg_conv ON messages(conversation_id, created_at ASC);

      CREATE TABLE IF NOT EXISTS saved_learning (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'hinglish',
        topic TEXT NOT NULL DEFAULT 'General',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_learning(user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS learning_activity (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        activity_type TEXT NOT NULL,
        activity_data TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_act_user ON learning_activity(user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS teacher_resources (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT 'General',
        grade_level TEXT NOT NULL DEFAULT 'All Grades',
        language TEXT NOT NULL DEFAULT 'hinglish',
        resource_type TEXT NOT NULL DEFAULT 'explanation',
        content TEXT NOT NULL,
        is_shared INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_tr_user ON teacher_resources(user_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS contact_messages (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  private hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  private verifyPassword(password: string, stored: string): boolean {
    const [salt, keyHex] = stored.split(':');
    if (!salt || !keyHex) return false;
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  }

  private signToken(userId: string, email: string): { token: string; expiresAt: number } {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + 60 * 60 * 24 * 7; // 7 days
    const jti = crypto.randomUUID();
    const payload = Buffer.from(
      JSON.stringify({ sub: userId, email, jti, iat: now, exp: expiresAt }),
    ).toString('base64url');

    const signature = crypto
      .createHmac('sha256', config.jwtSecret)
      .update(`${header}.${payload}`)
      .digest('base64url');

    return { token: `${header}.${payload}.${signature}`, expiresAt };
  }

  private parseAndVerifyToken(token: string): { sub: string; jti: string; exp: number } | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expected = crypto
      .createHmac('sha256', config.jwtSecret)
      .update(`${header}.${payload}`)
      .digest('base64url');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    try {
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        sub?: string;
        jti?: string;
        exp?: number;
      };
      if (!decoded.sub || !decoded.jti || !decoded.exp) return null;
      if (decoded.exp < Math.floor(Date.now() / 1000)) return null;

      const revoked = this.db
        .prepare('SELECT jti FROM revoked_tokens WHERE jti = ?')
        .get(decoded.jti) as { jti: string } | undefined;
      if (revoked) return null;

      return { sub: decoded.sub, jti: decoded.jti, exp: decoded.exp };
    } catch {
      return null;
    }
  }

  private mapUser(row: SqliteUserRow): UserProfile {
    let interests: string[] = [];
    try {
      const parsed = JSON.parse(row.learning_interests);
      if (Array.isArray(parsed)) interests = parsed.map(String);
    } catch {
      interests = [];
    }

    return {
      id: row.id,
      name: row.name,
      email: row.email,
      preferredLanguage: (row.preferred_language || 'hinglish') as LanguagePreference,
      learningLevel: row.learning_level || '',
      educationBoard: row.education_board || '',
      learningInterests: interests,
      preferredMode: (row.preferred_mode || 'voice') as InteractionMode,
      accountRole: (row.account_role || 'student') as AccountRole,
      onboardingCompleted: Boolean(row.onboarding_completed),
      createdAt: row.created_at,
    };
  }

  public async ensureWorkspaceUser(input: {
    id: string;
    email: string;
    name?: string;
    accountRole?: AccountRole;
  }): Promise<UserProfile> {
    const existing = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(input.id) as unknown as SqliteUserRow | undefined;
    if (existing) {
      return this.mapUser(existing);
    }

    const email = input.email.trim().toLowerCase();
    const now = new Date().toISOString();
    const role: AccountRole = input.accountRole === 'teacher' ? 'teacher' : 'student';
    this.db
      .prepare(
        `INSERT OR IGNORE INTO users (id, name, email, password_hash, account_role, onboarding_completed, created_at)
         VALUES (?, ?, ?, 'guest:workspace', ?, 1, ?)`,
      )
      .run(input.id, input.name?.trim() || 'Learner', email, role, now);

    const created = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(input.id) as unknown as SqliteUserRow;
    return this.mapUser(created);
  }

  public async upsertOAuthUser(input: {
    id: string;
    email: string;
    name: string;
    accountRole?: AccountRole;
  }): Promise<UserProfile> {
    const email = input.email.trim().toLowerCase();
    const byId = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(input.id) as unknown as SqliteUserRow | undefined;

    if (byId) {
      if (input.accountRole && byId.account_role !== input.accountRole && !byId.onboarding_completed) {
        this.db.prepare('UPDATE users SET account_role = ? WHERE id = ?').run(input.accountRole, input.id);
        const refreshed = this.db
          .prepare('SELECT * FROM users WHERE id = ?')
          .get(input.id) as unknown as SqliteUserRow;
        return this.mapUser(refreshed);
      }
      return this.mapUser(byId);
    }

    const byEmail = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as unknown as SqliteUserRow | undefined;

    if (byEmail) {
      return this.mapUser(byEmail);
    }

    const now = new Date().toISOString();
    const role: AccountRole = input.accountRole === 'teacher' ? 'teacher' : 'student';
    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, account_role, onboarding_completed, created_at)
         VALUES (?, ?, ?, 'oauth:firebase', ?, 0, ?)`,
      )
      .run(input.id, input.name.trim() || 'Learner', email, role, now);

    const created = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(input.id) as unknown as SqliteUserRow;
    return this.mapUser(created);
  }

  public async revokeRawToken(token: string, expiresAtSec: number): Promise<void> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    this.db
      .prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)')
      .run(tokenHash, expiresAtSec);
  }

  public async isRawTokenRevoked(token: string): Promise<boolean> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const row = this.db
      .prepare('SELECT jti FROM revoked_tokens WHERE jti = ?')
      .get(tokenHash) as { jti: string } | undefined;
    return Boolean(row);
  }

  public async register(input: {
    name: string;
    email: string;
    password: string;
    accountRole?: AccountRole;
  }): Promise<AuthSession> {
    const email = input.email.trim().toLowerCase();
    const existing = this.db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(email) as { id: string } | undefined;
    if (existing) {
      throw new StorageAuthError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = this.hashPassword(input.password);
    const role: AccountRole = input.accountRole === 'teacher' ? 'teacher' : 'student';

    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, account_role, onboarding_completed, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?)`,
      )
      .run(id, input.name.trim(), email, passwordHash, role, now);

    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as SqliteUserRow;
    const { token, expiresAt } = this.signToken(id, email);
    return {
      accessToken: token,
      expiresAt,
      user: this.mapUser(row),
    };
  }

  public async login(input: { email: string; password: string }): Promise<AuthSession> {
    const email = input.email.trim().toLowerCase();
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email) as unknown as SqliteUserRow | undefined;

    if (!row || !this.verifyPassword(input.password, row.password_hash)) {
      throw new StorageAuthError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const { token, expiresAt } = this.signToken(row.id, row.email);
    return {
      accessToken: token,
      expiresAt,
      user: this.mapUser(row),
    };
  }

  public async verifyAccessToken(token: string): Promise<UserProfile | null> {
    const claims = this.parseAndVerifyToken(token);
    if (!claims) return null;
    const row = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(claims.sub) as unknown as SqliteUserRow | undefined;
    return row ? this.mapUser(row) : null;
  }

  public async logout(token: string): Promise<void> {
    const claims = this.parseAndVerifyToken(token);
    if (!claims) return;
    this.db
      .prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?, ?)')
      .run(claims.jti, claims.exp);
  }

  public async requestPasswordReset(
    email: string,
  ): Promise<{ message: string; resetTokenForDev?: string }> {
    const normalized = email.trim().toLowerCase();
    const user = this.db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(normalized) as { id: string } | undefined;

    if (!user) {
      // Do not leak email existence
      return {
        message: 'If an account matches this email, password reset instructions have been prepared.',
      };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = Date.now() + 1000 * 60 * 30; // 30 minutes

    this.db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(user.id);
    this.db
      .prepare('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .run(tokenHash, user.id, expiresAt);

    return {
      message:
        'Local recovery token created. Enter the recovery token below to set a new password (configure Supabase SMTP in production for emailed reset links).',
      resetTokenForDev: config.nodeEnv !== 'production' ? rawToken : undefined,
    };
  }

  public async completePasswordReset(token: string, newPassword: string): Promise<void> {
    const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
    const row = this.db
      .prepare('SELECT user_id, expires_at FROM password_resets WHERE token_hash = ?')
      .get(tokenHash) as { user_id: string; expires_at: number } | undefined;

    if (!row || row.expires_at < Date.now()) {
      throw new StorageAuthError('Reset token is invalid or expired.', 400, 'INVALID_RESET_TOKEN');
    }

    const passwordHash = this.hashPassword(newPassword);
    this.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(passwordHash, row.user_id);
    this.db.prepare('DELETE FROM password_resets WHERE token_hash = ?').run(tokenHash);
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
    const existing = this.db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(userId) as unknown as SqliteUserRow | undefined;
    if (!existing) {
      throw new StorageAuthError('User profile not found.', 404, 'USER_NOT_FOUND');
    }

    const current = this.mapUser(existing);
    const nextName = updates.name !== undefined ? updates.name.trim() : current.name;
    const nextLang = updates.preferredLanguage ?? current.preferredLanguage;
    const nextLevel = updates.learningLevel !== undefined ? updates.learningLevel.trim() : current.learningLevel;
    const nextBoard = updates.educationBoard !== undefined ? updates.educationBoard.trim() : current.educationBoard;
    const nextInterests = updates.learningInterests ?? current.learningInterests;
    const nextMode = updates.preferredMode ?? current.preferredMode;
    const nextRole = updates.accountRole ?? current.accountRole;
    const nextOnboarding = updates.onboardingCompleted ?? current.onboardingCompleted;

    this.db
      .prepare(
        `UPDATE users
         SET name = ?, preferred_language = ?, learning_level = ?, education_board = ?,
             learning_interests = ?, preferred_mode = ?, account_role = ?, onboarding_completed = ?
         WHERE id = ?`,
      )
      .run(
        nextName,
        nextLang,
        nextLevel,
        nextBoard,
        JSON.stringify(nextInterests),
        nextMode,
        nextRole,
        nextOnboarding ? 1 : 0,
        userId,
      );

    const updated = this.db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as SqliteUserRow;
    return this.mapUser(updated);
  }

  public async listConversations(userId: string): Promise<ConversationRecord[]> {
    const rows = this.db
      .prepare(
        `SELECT c.*,
                (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
                (SELECT m2.content FROM messages m2 WHERE m2.conversation_id = c.id ORDER BY m2.created_at DESC LIMIT 1) AS last_message_preview
         FROM conversations c
         WHERE c.user_id = ?
         ORDER BY c.updated_at DESC`,
      )
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      title: String(r.title),
      language: String(r.language) as LanguagePreference,
      lastInteractionId: r.last_interaction_id ? String(r.last_interaction_id) : null,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
      messageCount: Number(r.message_count || 0),
      lastMessagePreview: r.last_message_preview ? String(r.last_message_preview).slice(0, 140) : '',
    }));
  }

  public async getConversation(
    userId: string,
    conversationId: string,
  ): Promise<{ conversation: ConversationRecord; messages: MessageRecord[] } | null> {
    const conv = this.db
      .prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?')
      .get(conversationId, userId) as Record<string, unknown> | undefined;
    if (!conv) return null;

    const msgs = this.db
      .prepare('SELECT * FROM messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at ASC')
      .all(conversationId, userId) as Array<Record<string, unknown>>;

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
      messages: msgs.map((m) => ({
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
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO conversations (id, user_id, title, language, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(id, userId, input.title, input.language, now, now);

    return {
      id,
      userId,
      title: input.title,
      language: input.language,
      lastInteractionId: null,
      createdAt: now,
      updatedAt: now,
      messageCount: 0,
      lastMessagePreview: '',
    };
  }

  public async updateConversationMeta(
    userId: string,
    conversationId: string,
    updates: { title?: string; language?: LanguagePreference; lastInteractionId?: string | null },
  ): Promise<void> {
    const existing = this.db
      .prepare('SELECT * FROM conversations WHERE id = ? AND user_id = ?')
      .get(conversationId, userId) as Record<string, unknown> | undefined;
    if (!existing) return;

    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE conversations
         SET title = ?, language = ?, last_interaction_id = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .run(
        updates.title ?? String(existing.title),
        updates.language ?? String(existing.language),
        updates.lastInteractionId !== undefined
          ? updates.lastInteractionId
          : (existing.last_interaction_id as string | null),
        now,
        conversationId,
        userId,
      );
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
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO messages (id, conversation_id, user_id, role, content, language, model_used, provider_used, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.conversationId,
        userId,
        input.role,
        input.content,
        input.language,
        input.modelUsed ?? null,
        input.providerUsed ?? null,
        now,
      );

    this.db
      .prepare('UPDATE conversations SET updated_at = ? WHERE id = ? AND user_id = ?')
      .run(now, input.conversationId, userId);

    return {
      id,
      conversationId: input.conversationId,
      userId,
      role: input.role,
      content: input.content,
      language: input.language,
      modelUsed: input.modelUsed ?? null,
      providerUsed: input.providerUsed ?? null,
      createdAt: now,
    };
  }

  public async deleteConversation(userId: string, conversationId: string): Promise<boolean> {
    const result = this.db
      .prepare('DELETE FROM conversations WHERE id = ? AND user_id = ?')
      .run(conversationId, userId);
    return Number(result.changes) > 0;
  }

  public async deleteAllConversations(userId: string): Promise<number> {
    const result = this.db.prepare('DELETE FROM conversations WHERE user_id = ?').run(userId);
    return Number(result.changes);
  }

  public async listSavedLearning(userId: string): Promise<SavedLearningRecord[]> {
    const rows = this.db
      .prepare('SELECT * FROM saved_learning WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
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
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO saved_learning (id, user_id, title, content, language, topic, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, userId, input.title, input.content, input.language, input.topic, now);

    return {
      id,
      userId,
      title: input.title,
      content: input.content,
      language: input.language,
      topic: input.topic,
      createdAt: now,
    };
  }

  public async deleteSavedLearning(userId: string, id: string): Promise<boolean> {
    const result = this.db
      .prepare('DELETE FROM saved_learning WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(result.changes) > 0;
  }

  public async listLearningActivity(userId: string, limit = 30): Promise<LearningActivityRecord[]> {
    const rows = this.db
      .prepare('SELECT * FROM learning_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
      .all(userId, limit) as Array<Record<string, unknown>>;

    return rows.map((r) => {
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(String(r.activity_data || '{}')) as Record<string, unknown>;
      } catch {
        data = {};
      }
      return {
        id: String(r.id),
        userId: String(r.user_id),
        activityType: String(r.activity_type),
        activityData: data,
        createdAt: String(r.created_at),
      };
    });
  }

  public async recordLearningActivity(
    userId: string,
    activityType: string,
    activityData: Record<string, unknown>,
  ): Promise<LearningActivityRecord> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO learning_activity (id, user_id, activity_type, activity_data, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(id, userId, activityType, JSON.stringify(activityData), now);

    return {
      id,
      userId,
      activityType,
      activityData,
      createdAt: now,
    };
  }

  public async listTeacherResources(userId: string): Promise<TeacherResourceRecord[]> {
    const rows = this.db
      .prepare(
        `SELECT tr.*, u.name AS author_name
         FROM teacher_resources tr
         LEFT JOIN users u ON u.id = tr.user_id
         WHERE tr.user_id = ? OR tr.is_shared = 1
         ORDER BY tr.created_at DESC`,
      )
      .all(userId) as Array<Record<string, unknown>>;

    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      authorName: r.author_name ? String(r.author_name) : 'Educator',
      title: String(r.title),
      subject: String(r.subject),
      gradeLevel: String(r.grade_level),
      language: String(r.language) as SupportedLanguage,
      resourceType: String(r.resource_type) as TeacherResourceRecord['resourceType'],
      content: String(r.content),
      isShared: Boolean(r.is_shared),
      createdAt: String(r.created_at),
    }));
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
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO teacher_resources (id, user_id, title, subject, grade_level, language, resource_type, content, is_shared, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        userId,
        input.title,
        input.subject,
        input.gradeLevel,
        input.language,
        input.resourceType,
        input.content,
        input.isShared ? 1 : 0,
        now,
      );

    const userRow = this.db.prepare('SELECT name FROM users WHERE id = ?').get(userId) as
      | { name: string }
      | undefined;

    return {
      id,
      userId,
      authorName: userRow?.name || 'Educator',
      title: input.title,
      subject: input.subject,
      gradeLevel: input.gradeLevel,
      language: input.language,
      resourceType: input.resourceType,
      content: input.content,
      isShared: input.isShared,
      createdAt: now,
    };
  }

  public async deleteTeacherResource(userId: string, id: string): Promise<boolean> {
    const result = this.db
      .prepare('DELETE FROM teacher_resources WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(result.changes) > 0;
  }

  public async saveContactMessage(input: ContactSubmissionInput): Promise<{ id: string; createdAt: string }> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO contact_messages (id, name, email, role, subject, message, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, input.name, input.email, input.role, input.subject, input.message, now);
    return { id, createdAt: now };
  }
}
