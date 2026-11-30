import type { ConversationRecord, SavedLearningRecord, UserProfile } from '../types';

const SAVED_CACHE_KEY = 'sikshavoice_offline_saved_v1';
const CONVERSATIONS_CACHE_KEY = 'sikshavoice_offline_convs_v1';
const USER_CACHE_KEY = 'sikshavoice_user_cache';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues on low-end devices
  }
}

export function cacheSavedLearning(items: SavedLearningRecord[]): void {
  writeJson(SAVED_CACHE_KEY, items);
}

export function getCachedSavedLearning(): SavedLearningRecord[] {
  return readJson<SavedLearningRecord[]>(SAVED_CACHE_KEY, []);
}

export function cacheConversations(items: ConversationRecord[]): void {
  writeJson(CONVERSATIONS_CACHE_KEY, items.slice(0, 25));
}

export function getCachedConversations(): ConversationRecord[] {
  return readJson<ConversationRecord[]>(CONVERSATIONS_CACHE_KEY, []);
}

export function cacheUserProfile(user: UserProfile | null): void {
  if (!user) {
    try {
      localStorage.removeItem(USER_CACHE_KEY);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(USER_CACHE_KEY, user);
}

export function getCachedUserProfile(): UserProfile | null {
  return readJson<UserProfile | null>(USER_CACHE_KEY, null);
}
