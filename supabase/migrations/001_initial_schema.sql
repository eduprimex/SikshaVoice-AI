-- =============================================================================
-- SikshaVoice AI - Supabase PostgreSQL Schema & Security Policies
-- Designed for Firebase Auth (Google & Apple Sign-In) + Server-Verified Storage
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Users Profile Table (keyed by Firebase UID text)
-- -----------------------------------------------------------------------------
create table if not exists public.users (
  id text primary key,
  name text not null default '',
  email text not null unique,
  preferred_language text not null default 'hinglish' check (preferred_language in ('hi', 'en', 'hinglish', 'auto')),
  learning_level text not null default '',
  education_board text not null default '',
  learning_interests text[] not null default '{}',
  preferred_mode text not null default 'voice' check (preferred_mode in ('voice', 'text', 'both')),
  account_role text not null default 'student' check (account_role in ('student', 'teacher')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users enable row level security;

create policy "Restrict direct reads to own Firebase subject"
  on public.users for select
  to authenticated
  using (id = (select auth.jwt() ->> 'sub'));

create policy "Restrict direct inserts to own Firebase subject"
  on public.users for insert
  to authenticated
  with check (id = (select auth.jwt() ->> 'sub'));

create policy "Restrict direct updates to own Firebase subject"
  on public.users for update
  to authenticated
  using (id = (select auth.jwt() ->> 'sub'))
  with check (id = (select auth.jwt() ->> 'sub'));

-- -----------------------------------------------------------------------------
-- 2. Revoked Firebase Tokens (server-side logout invalidation)
-- -----------------------------------------------------------------------------
create table if not exists public.revoked_tokens (
  token_hash text primary key,
  expires_at bigint not null,
  created_at timestamptz not null default now()
);

alter table public.revoked_tokens enable row level security;
-- No anon/authenticated policies: strictly server-managed via service_role secret key

-- -----------------------------------------------------------------------------
-- 3. Conversations
-- -----------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.users(id) on delete cascade,
  title text not null default 'New Learning Session',
  language text not null default 'hinglish' check (language in ('hi', 'en', 'hinglish', 'auto')),
  last_interaction_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_user_updated
  on public.conversations(user_id, updated_at desc);

alter table public.conversations enable row level security;

create policy "Users can view own conversations"
  on public.conversations for select
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can create own conversations"
  on public.conversations for insert
  to authenticated
  with check (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can update own conversations"
  on public.conversations for update
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'))
  with check (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can delete own conversations"
  on public.conversations for delete
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

-- -----------------------------------------------------------------------------
-- 4. Messages
-- -----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id text not null references public.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  language text not null default 'hinglish',
  model_used text,
  provider_used text,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages(conversation_id, created_at asc);

create index if not exists idx_messages_user_id
  on public.messages(user_id);

alter table public.messages enable row level security;

create policy "Users can view messages in own conversations"
  on public.messages for select
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can insert messages in own conversations"
  on public.messages for insert
  to authenticated
  with check (
    user_id = (select auth.jwt() ->> 'sub')
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id and c.user_id = (select auth.jwt() ->> 'sub')
    )
  );

create policy "Users can delete messages in own conversations"
  on public.messages for delete
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

-- -----------------------------------------------------------------------------
-- 5. Saved Learning (Offline-syncable saved explanations)
-- -----------------------------------------------------------------------------
create table if not exists public.saved_learning (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.users(id) on delete cascade,
  title text not null,
  content text not null,
  language text not null default 'hinglish',
  topic text not null default 'General',
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_learning_user_created
  on public.saved_learning(user_id, created_at desc);

alter table public.saved_learning enable row level security;

create policy "Users can view own saved learning"
  on public.saved_learning for select
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can create own saved learning"
  on public.saved_learning for insert
  to authenticated
  with check (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can delete own saved learning"
  on public.saved_learning for delete
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

-- -----------------------------------------------------------------------------
-- 6. Learning Activity
-- -----------------------------------------------------------------------------
create table if not exists public.learning_activity (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.users(id) on delete cascade,
  activity_type text not null,
  activity_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_learning_activity_user_created
  on public.learning_activity(user_id, created_at desc);

alter table public.learning_activity enable row level security;

create policy "Users can view own learning activity"
  on public.learning_activity for select
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can insert own learning activity"
  on public.learning_activity for insert
  to authenticated
  with check (user_id = (select auth.jwt() ->> 'sub'));

-- -----------------------------------------------------------------------------
-- 7. Teacher Resources (Modular classroom materials)
-- -----------------------------------------------------------------------------
create table if not exists public.teacher_resources (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.users(id) on delete cascade,
  title text not null,
  subject text not null default 'General',
  grade_level text not null default 'All Grades',
  language text not null default 'hinglish',
  resource_type text not null default 'explanation' check (resource_type in ('explanation', 'practice_questions', 'lesson_plan', 'summary')),
  content text not null,
  is_shared boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_teacher_resources_user
  on public.teacher_resources(user_id, created_at desc);

alter table public.teacher_resources enable row level security;

create policy "Users can view own or shared teacher resources"
  on public.teacher_resources for select
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub') or is_shared = true);

create policy "Users can create own teacher resources"
  on public.teacher_resources for insert
  to authenticated
  with check (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can update own teacher resources"
  on public.teacher_resources for update
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'))
  with check (user_id = (select auth.jwt() ->> 'sub'));

create policy "Users can delete own teacher resources"
  on public.teacher_resources for delete
  to authenticated
  using (user_id = (select auth.jwt() ->> 'sub'));

-- -----------------------------------------------------------------------------
-- 8. Contact Submissions (Server-side restricted)
-- -----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  role text not null default 'student',
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
-- No anon/authenticated policies: inserted exclusively by validated backend API

-- -----------------------------------------------------------------------------
-- 9. Defense-in-depth: Revoke unauthenticated anon Data API privileges
-- -----------------------------------------------------------------------------
revoke all on public.users, public.revoked_tokens, public.conversations, public.messages,
  public.saved_learning, public.learning_activity, public.teacher_resources, public.contact_messages
  from anon;
