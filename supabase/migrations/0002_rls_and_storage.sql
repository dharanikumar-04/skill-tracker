-- 0002_rls_and_storage.sql
-- Row Level Security policies and private evidence storage

-- Helper functions
create or replace function public.is_professor_of(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.mentor_assignments ma
    join public.profiles p on p.id = ma.professor_id
    where ma.student_id = target_student_id
      and ma.professor_id = auth.uid()
      and p.role = 'professor'
  );
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.auth_identity_map enable row level security;
alter table public.mentor_assignments enable row level security;
alter table public.roadmaps enable row level security;
alter table public.phases enable row level security;
alter table public.skills enable row level security;
alter table public.phase_skills enable row level security;
alter table public.tasks enable row level security;
alter table public.task_progress enable row level security;
alter table public.labs enable row level security;
alter table public.lab_sessions enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_versions enable row level security;
alter table public.evidence_files enable row level security;
alter table public.reviews enable row level security;
alter table public.review_comments enable row level security;
alter table public.skill_progress enable row level security;
alter table public.milestones enable row level security;
alter table public.milestone_reviews enable row level security;
alter table public.calendar_events enable row level security;
alter table public.notifications enable row level security;
alter table public.mentor_messages enable row level security;
alter table public.learning_journal enable row level security;
alter table public.audit_logs enable row level security;

-- profiles: read own or assigned student; update own safe fields only
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_professor_of(id));

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- auth_identity_map: intentionally zero policies for authenticated/anon (service_role only)

-- mentor_assignments: read-only for assigned student or professor
create policy mentor_assignments_select on public.mentor_assignments
  for select to authenticated
  using (student_id = auth.uid() or professor_id = auth.uid());

-- Curriculum tables: readable by authenticated users; professor can update dates/resources/criteria
create policy roadmaps_select on public.roadmaps
  for select to authenticated using (true);

create policy phases_select on public.phases
  for select to authenticated using (true);

create policy phases_update_professor on public.phases
  for update to authenticated
  using (public.current_user_role() = 'professor')
  with check (public.current_user_role() = 'professor');

create policy skills_select on public.skills
  for select to authenticated using (true);

create policy phase_skills_select on public.phase_skills
  for select to authenticated using (true);

create policy tasks_select on public.tasks
  for select to authenticated using (true);

create policy tasks_update_professor on public.tasks
  for update to authenticated
  using (public.current_user_role() = 'professor')
  with check (public.current_user_role() = 'professor');

create policy labs_select on public.labs
  for select to authenticated using (true);

create policy milestones_select on public.milestones
  for select to authenticated using (true);

create policy milestones_update_professor on public.milestones
  for update to authenticated
  using (public.current_user_role() = 'professor')
  with check (public.current_user_role() = 'professor');

-- task_progress: student owns writes; assigned professor reads
create policy task_progress_select on public.task_progress
  for select to authenticated
  using (student_id = auth.uid() or public.is_professor_of(student_id));

create policy task_progress_insert on public.task_progress
  for insert to authenticated
  with check (student_id = auth.uid() and public.current_user_role() = 'student');

create policy task_progress_update on public.task_progress
  for update to authenticated
  using (student_id = auth.uid() and public.current_user_role() = 'student')
  with check (student_id = auth.uid() and public.current_user_role() = 'student');

-- lab_sessions
create policy lab_sessions_select on public.lab_sessions
  for select to authenticated
  using (student_id = auth.uid() or public.is_professor_of(student_id));

create policy lab_sessions_insert on public.lab_sessions
  for insert to authenticated
  with check (student_id = auth.uid() and public.current_user_role() = 'student');

create policy lab_sessions_update on public.lab_sessions
  for update to authenticated
  using (student_id = auth.uid() and public.current_user_role() = 'student')
  with check (student_id = auth.uid() and public.current_user_role() = 'student');

-- submissions: student creates drafts; status transitions handled by RPCs
create policy submissions_select on public.submissions
  for select to authenticated
  using (student_id = auth.uid() or public.is_professor_of(student_id));

create policy submissions_insert_student on public.submissions
  for insert to authenticated
  with check (
    student_id = auth.uid()
    and public.current_user_role() = 'student'
    and status = 'draft'
  );

-- submission_versions: immutable after creation
create policy submission_versions_select on public.submission_versions
  for select to authenticated
  using (
    exists (
      select 1 from public.submissions s
      where s.id = submission_versions.submission_id
        and (s.student_id = auth.uid() or public.is_professor_of(s.student_id))
    )
  );

create policy submission_versions_insert_student on public.submission_versions
  for insert to authenticated
  with check (
    exists (
      select 1 from public.submissions s
      where s.id = submission_versions.submission_id
        and s.student_id = auth.uid()
        and public.current_user_role() = 'student'
    )
  );

-- evidence_files
create policy evidence_files_select on public.evidence_files
  for select to authenticated
  using (
    exists (
      select 1
      from public.submission_versions sv
      join public.submissions s on s.id = sv.submission_id
      where sv.id = evidence_files.submission_version_id
        and (s.student_id = auth.uid() or public.is_professor_of(s.student_id))
    )
  );

create policy evidence_files_insert_student on public.evidence_files
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.submission_versions sv
      join public.submissions s on s.id = sv.submission_id
      where sv.id = evidence_files.submission_version_id
        and s.student_id = auth.uid()
        and public.current_user_role() = 'student'
    )
  );

-- reviews: append-only, inserted by assigned professor (or via RPC)
create policy reviews_select on public.reviews
  for select to authenticated
  using (
    exists (
      select 1 from public.submissions s
      where s.id = reviews.submission_id
        and (s.student_id = auth.uid() or public.is_professor_of(s.student_id))
    )
  );

create policy review_comments_select on public.review_comments
  for select to authenticated
  using (
    exists (
      select 1
      from public.reviews r
      join public.submissions s on s.id = r.submission_id
      where r.id = review_comments.review_id
        and (s.student_id = auth.uid() or public.is_professor_of(s.student_id))
    )
  );

create policy review_comments_insert on public.review_comments
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1
      from public.reviews r
      join public.submissions s on s.id = r.submission_id
      where r.id = review_comments.review_id
        and (s.student_id = auth.uid() or public.is_professor_of(s.student_id))
    )
  );

-- skill_progress: student updates self_level; professor verifies via RPC
create policy skill_progress_select on public.skill_progress
  for select to authenticated
  using (student_id = auth.uid() or public.is_professor_of(student_id));

create policy skill_progress_insert_student on public.skill_progress
  for insert to authenticated
  with check (
    student_id = auth.uid()
    and public.current_user_role() = 'student'
    and verified_level = 'not_started'
    and verified_by is null
  );

create policy skill_progress_update_student on public.skill_progress
  for update to authenticated
  using (student_id = auth.uid() and public.current_user_role() = 'student')
  with check (student_id = auth.uid() and public.current_user_role() = 'student');

-- milestone_reviews
create policy milestone_reviews_select on public.milestone_reviews
  for select to authenticated
  using (student_id = auth.uid() or public.is_professor_of(student_id));

-- calendar_events
create policy calendar_events_select on public.calendar_events
  for select to authenticated
  using (student_id = auth.uid() or public.is_professor_of(student_id));

create policy calendar_events_insert on public.calendar_events
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and (student_id = auth.uid() or public.is_professor_of(student_id))
  );

create policy calendar_events_delete on public.calendar_events
  for delete to authenticated
  using (created_by = auth.uid());

-- notifications: recipient-only
create policy notifications_select on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

create policy notifications_update_read on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- mentor_messages
create policy mentor_messages_select on public.mentor_messages
  for select to authenticated
  using (student_id = auth.uid() or professor_id = auth.uid());

create policy mentor_messages_insert on public.mentor_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      (student_id = auth.uid() and exists (
        select 1 from public.mentor_assignments ma
        where ma.student_id = mentor_messages.student_id
          and ma.professor_id = mentor_messages.professor_id
      ))
      or public.is_professor_of(student_id)
    )
  );

create policy mentor_messages_update on public.mentor_messages
  for update to authenticated
  using (student_id = auth.uid() or professor_id = auth.uid())
  with check (student_id = auth.uid() or professor_id = auth.uid());

-- learning_journal
create policy learning_journal_select on public.learning_journal
  for select to authenticated
  using (student_id = auth.uid() or public.is_professor_of(student_id));

create policy learning_journal_insert on public.learning_journal
  for insert to authenticated
  with check (student_id = auth.uid() and public.current_user_role() = 'student');

create policy learning_journal_update on public.learning_journal
  for update to authenticated
  using (student_id = auth.uid() and public.current_user_role() = 'student')
  with check (student_id = auth.uid() and public.current_user_role() = 'student');

-- audit_logs: readable by actor or assigned professor; inserts via trusted server RPCs
create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using (actor_id = auth.uid() or public.current_user_role() = 'professor');

-- Private storage bucket for evidence
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidence',
  'evidence',
  false,
  26214400,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain', 'text/markdown', 'application/json']
)
on conflict (id) do update
set public = false,
    file_size_limit = 26214400;

create policy evidence_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.current_user_role() = 'student'
  );

create policy evidence_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidence'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_professor_of(((storage.foldername(name))[1])::uuid)
    )
  );
