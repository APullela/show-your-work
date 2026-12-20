-- Safe to run more than once. Applied automatically by `npm run db:setup`
-- (Postgres) and on first use of the local PGlite database.

create table if not exists "user" (
  id text primary key,
  name text not null,
  email text not null unique,
  email_verified boolean not null default false,
  image text,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists "session" (
  id text primary key,
  expires_at timestamptz not null,
  token text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ip_address text,
  user_agent text,
  user_id text not null references "user"(id) on delete cascade
);

create table if not exists account (
  id text primary key,
  account_id text not null,
  provider_id text not null,
  user_id text not null references "user"(id) on delete cascade,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  scope text,
  password text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists verification (
  id text primary key,
  identifier text not null,
  value text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists rate_limit (
  id text primary key,
  key text not null unique,
  count integer not null,
  last_request bigint not null
);

-- The question bank. wrong_line, misconception, explanation and correction are
-- the hidden answer key. They are never sent to the browser before submission.
create table if not exists question (
  id text primary key,
  course_id text not null,
  unit_number integer not null,
  difficulty integer not null check (difficulty between 1 and 4),
  student_name text not null,
  personality text not null,
  prompt text not null,
  lines jsonb not null,
  wrong_line integer,
  misconception text,
  options jsonb not null,
  explanation text not null,
  correction text,
  source text not null default 'ai',
  created_at timestamptz not null default now()
);
-- Result of the quick recheck: 'ok', 'bad' (never shown), or null if not rechecked yet.
alter table question add column if not exists checked text;
create index if not exists question_scope on question (course_id, unit_number);

create table if not exists practice (
  id text primary key,
  user_id text not null references "user"(id) on delete cascade,
  course_id text not null,
  unit_number integer,
  total integer not null default 5,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists practice_user on practice (user_id, created_at);

create table if not exists attempt (
  id text primary key,
  practice_id text not null references practice(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  question_id text not null references question(id),
  position integer not null,
  line_guess integer,
  misconception_guess text,
  feedback text,
  line_correct boolean,
  misconception_correct boolean,
  feedback_score integer,
  coaching jsonb,
  student_reply jsonb,
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (practice_id, position)
);
-- The conversation after the first reply.
alter table attempt add column if not exists chat jsonb not null default '[]'::jsonb;
alter table attempt add column if not exists hint_used boolean not null default false;
-- What the teacher wrote first, if they improved their feedback, and how many times they tried.
alter table attempt add column if not exists first_try jsonb;
alter table attempt add column if not exists retries integer not null default 0;
create index if not exists attempt_user on attempt (user_id, submitted_at);

-- Teachers can report a question that looks wrong.
create table if not exists question_flag (
  question_id text not null references question(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (question_id, user_id)
);

-- One row per AI request, used to cap spending.
create table if not exists ai_call (
  id bigserial primary key,
  user_id text,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_call_time on ai_call (created_at);

-- What the second AI check decided about each question or class AI wrote. Only the verdict, for "How it works".
create table if not exists key_check (
  id bigserial primary key,
  passed boolean not null,
  created_at timestamptz not null default now()
);

-- Whole-class mode: five students, one question. The sets and their answer key are in data/class-sets.json.
create table if not exists class_attempt (
  id text primary key,
  user_id text not null references "user"(id) on delete cascade,
  set_id text not null,
  picked jsonb not null,
  misconception_guess text not null,
  feedback text not null,
  sorted integer not null,
  misconception_correct boolean not null,
  feedback_score integer,
  coaching jsonb,
  created_at timestamptz not null default now()
);
alter table class_attempt add column if not exists retries integer not null default 0;
create index if not exists class_attempt_user on class_attempt (user_id, created_at);

-- Grand score report: a teacher shares a code, and another account uses it to add their scores.
create table if not exists report_share (
  owner_id text primary key references "user"(id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists report_link (
  viewer_id text not null references "user"(id) on delete cascade,
  owner_id text not null references "user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (viewer_id, owner_id)
);

-- Weak spots: sessions that fix missed ideas ('fix') or use questions written for one teacher ('fresh').
alter table practice add column if not exists mode text;
alter table practice add column if not exists focus jsonb;
alter table question add column if not exists made_for text references "user"(id) on delete set null;
alter table attempt add column if not exists note text;
alter table attempt add column if not exists later jsonb;
create index if not exists question_made_for on question (made_for);

-- Whole classes written by AI. Saved once a second check agrees with the answer key.
create table if not exists class_set (
  id text primary key,
  course_id text not null,
  unit_number integer not null,
  prompt text not null,
  wrong_line integer not null,
  misconception text not null,
  options jsonb not null,
  explanation text not null,
  correction text not null,
  students jsonb not null,
  made_for text references "user"(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists class_set_course on class_set (course_id);

-- Live rounds: one big screen, and phones that join with a code. No accounts or names for the phones. Deleted after a day.
create table if not exists live_room (
  code text primary key,
  host_id text not null references "user"(id) on delete cascade,
  questions jsonb not null,
  step integer not null default -1,
  shown boolean not null default false,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists live_player (
  code text not null references live_room(code) on delete cascade,
  player text not null,
  created_at timestamptz not null default now(),
  primary key (code, player)
);
create table if not exists live_answer (
  code text not null references live_room(code) on delete cascade,
  step integer not null,
  player text not null,
  line integer,
  feedback text,
  met jsonb,
  primary key (code, step, player)
);
