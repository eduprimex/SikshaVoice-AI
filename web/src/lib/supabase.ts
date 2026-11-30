import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const publishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

// Note: Only safe public publishable keys are ever read on the browser client.
// Never place SUPABASE_SECRET_KEY in frontend environment variables.
export const supabaseClient: SupabaseClient | null =
  url && publishableKey ? createClient(url, publishableKey) : null;
