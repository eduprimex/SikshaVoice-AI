import { config } from '../../config/env.js';
import { SupabaseStore } from './supabaseStore.js';
import type { StorageStore } from './types.js';

let storeInstance: StorageStore | null = null;

export async function getStore(): Promise<StorageStore> {
  if (storeInstance) return storeInstance;

  if (config.storageDriver === 'supabase') {
    const sb = new SupabaseStore();
    await sb.init();
    storeInstance = sb;
  } else {
    const { SqliteStore } = await import('./sqliteStore.js');
    const sqlite = new SqliteStore();
    await sqlite.init();
    storeInstance = sqlite;
  }
  return storeInstance;
}

export function resetStoreForTests(customStore: StorageStore): void {
  storeInstance = customStore;
}
