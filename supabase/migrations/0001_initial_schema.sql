-- 0001_initial_schema.sql
-- Core schema for Skill Tracker for Squaddies

create extension if not exists pgcrypto;

-- Finite state enums
create type public.user_role as enum ('student', 'professor');
create type public.task_status as enum ('not_started', 'in_progress', 'completed', 'blocked');
create type public.task_priority as enum ('low', 'medium', 'high', 'critical');
create type public.submission_status as enum (
  'draft',
  'submitted',
  'under_review',
  'revision_requested',
  'resubmitted',
  'approved'
);
create type public.skill_level as enum (
  'not_started',
  'learning',
  'practicing',
  'demonstrated',
  'verified'
);
create type public.review_decision as enum ('approved', 'revision_requested');
create type public.milestone_status as enum ('pending', 'in_progress', 'achieved', 'needs_work');
create type public.notification_type as enum (
  'submission_reviewed',
  'revision_requested',
  'new_feedback',
  'submission_approved',
  'milestone_update',
  'mentor_message',
  'upcoming_deadline'
);

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- Profiles (linked 1:1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(trim(username)) and length(username) between 3 and 40),
  full_name text not null check (length(trim(full_name)) >= 2),
  role public.user_role not null,
  avatar_url text,
  must_change_password boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Server-only username -> internal auth identity mapping (never readable by browser clients)
create table public.auth_identity_map (
  user_id uuid primary key references auth.users(id) on delete cascade,
  internal_email text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

-- Dedicated mentor assignment
create table public.mentor_assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete restrict,
  professor_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  unique (student_id, professor_id),
  check (student_id <> professor_id)
);

-- 12-week curriculum structure
create table public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  duration_weeks integer not null default 12 check (duration_weeks > 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_roadmaps_updated_at
  before update on public.roadmaps
  for each row execute function public.set_updated_at();

create table public.phases (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  title text not null,
  description text not null default '',
  objectives text[] not null default '{}',
  week_start integer not null check (week_start >= 1),
  week_end integer not null check (week_end >= week_start),
  position integer not null check (position >= 1),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (roadmap_id, position)
);

create trigger trg_phases_updated_at
  before update on public.phases
  for each row execute function public.set_updated_at();

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text not null,
  category text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.phase_skills (
  phase_id uuid not null references public.phases(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  primary key (phase_id, skill_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.phases(id) on delete cascade,
  title text not null,
  description text not null,
  acceptance_criteria text not null default '',
  resources jsonb not null default '[]'::jsonb,
  due_at timestamptz,
  priority public.task_priority not null default 'medium',
  position integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_tasks_phase_position on public.tasks(phase_id, position);

create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.task_progress (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status public.task_status not null default 'not_started',
  completed_at timestamptz,
  notes text not null default '',
  updated_at timestamptz not null default timezone('utc', now()),
  unique (task_id, student_id)
);

create index idx_task_progress_student on public.task_progress(student_id);

create trigger trg_task_progress_updated_at
  before update on public.task_progress
  for each row execute function public.set_updated_at();

-- Authorized security labs
create table public.labs (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.phases(id) on delete cascade,
  title text not null,
  objective text not null,
  instructions text not null,
  safety_scope text not null,
  environment_details text not null,
  completion_criteria text not null,
  position integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_labs_updated_at
  before update on public.labs
  for each row execute function public.set_updated_at();

create table public.lab_sessions (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  notes text not null default '',
  status public.task_status not null default 'not_started',
  updated_at timestamptz not null default timezone('utc', now()),
  unique (lab_id, student_id)
);

create trigger trg_lab_sessions_updated_at
  before update on public.lab_sessions
  for each row execute function public.set_updated_at();

-- Submissions and immutable version history
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete restrict,
  task_id uuid references public.tasks(id) on delete set null,
  lab_id uuid references public.labs(id) on delete set null,
  title text not null check (length(trim(title)) >= 3),
  status public.submission_status not null default 'draft',
  current_version integer not null default 1 check (current_version >= 1),
  submitted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (task_id is not null or lab_id is not null)
);

create index idx_submissions_student_status on public.submissions(student_id, status);

create trigger trg_submissions_updated_at
  before update on public.submissions
  for each row execute function public.set_updated_at();

create table public.submission_versions (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete restrict,
  version_number integer not null check (version_number >= 1),
  explanation text not null check (length(trim(explanation)) >= 10),
  created_at timestamptz not null default timezone('utc', now()),
  unique (submission_id, version_number)
);

create table public.evidence_files (
  id uuid primary key default gen_random_uuid(),
  submission_version_id uuid not null references public.submission_versions(id) on delete restrict,
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  created_at timestamptz not null default timezone('utc', now())
);

-- Append-only professor reviews
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete restrict,
  submission_version_id uuid not null references public.submission_versions(id) on delete restrict,
  professor_id uuid not null references public.profiles(id) on delete restrict,
  decision public.review_decision not null,
  feedback text not null check (length(trim(feedback)) >= 10),
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_reviews_submission on public.reviews(submission_id, created_at desc);

create table public.review_comments (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews(id) on delete cascade,
  evidence_file_id uuid references public.evidence_files(id) on delete set null,
  author_id uuid not null references public.profiles(id) on delete restrict,
  body text not null check (length(trim(body)) >= 1),
  location_metadata jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- Skills: separate self-assessment and professor verification
create table public.skill_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  self_level public.skill_level not null default 'not_started' check (self_level <> 'verified'),
  verified_level public.skill_level not null default 'not_started',
  verified_by uuid references public.profiles(id) on delete set null,
  rationale text not null default '',
  verified_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (student_id, skill_id)
);

create trigger trg_skill_progress_updated_at
  before update on public.skill_progress
  for each row execute function public.set_updated_at();

-- Milestones and professor milestone reviews
create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  phase_id uuid not null references public.phases(id) on delete cascade,
  title text not null,
  criteria text not null,
  due_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_milestones_updated_at
  before update on public.milestones
  for each row execute function public.set_updated_at();

create table public.milestone_reviews (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete restrict,
  student_id uuid not null references public.profiles(id) on delete restrict,
  professor_id uuid not null references public.profiles(id) on delete restrict,
  status public.milestone_status not null,
  feedback text not null,
  created_at timestamptz not null default timezone('utc', now())
);

-- Calendar events
create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text not null default '',
  start_at timestamptz not null,
  end_at timestamptz,
  source_type text not null default 'personal',
  source_id uuid,
  created_at timestamptz not null default timezone('utc', now())
);

-- Persisted student/professor notifications (source of truth for Inbox)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  preview text not null,
  related_type text not null,
  related_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_notifications_user_unread on public.notifications(user_id, read_at, created_at desc);

-- General mentoring communication
create table public.mentor_messages (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  professor_id uuid not null references public.profiles(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  submission_id uuid references public.submissions(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  skill_id uuid references public.skills(id) on delete set null,
  body text not null check (length(trim(body)) >= 1),
  follow_up_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- Learning journal
create table public.learning_journal (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  phase_id uuid references public.phases(id) on delete set null,
  title text not null,
  content text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_learning_journal_updated_at
  before update on public.learning_journal
  for each row execute function public.set_updated_at();

-- Immutable audit trail
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_audit_logs_entity on public.audit_logs(entity_type, entity_id, created_at desc);
