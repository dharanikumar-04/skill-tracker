-- 0003_workflow_rpcs_and_triggers.sql
-- Server-side state-transition validation, coupled notifications, and anti-tamper triggers

-- Prevent client tampering with immutable profile fields (role, username)
create or replace function public.guard_profile_immutable_fields()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.role <> old.role then
      raise exception 'Role cannot be modified by client';
    end if;
    if new.username <> old.username then
      raise exception 'Username cannot be modified by client';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_guard_profile_immutable_fields
  before update on public.profiles
  for each row execute function public.guard_profile_immutable_fields();

-- Prevent student from self-verifying skills
create or replace function public.guard_skill_verification_fields()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('authenticated', 'anon') and public.current_user_role() = 'student' then
    if new.verified_level is distinct from old.verified_level
      or new.verified_by is distinct from old.verified_by
      or new.verified_at is distinct from old.verified_at
      or new.rationale is distinct from old.rationale then
      raise exception 'Only an assigned professor may verify skill levels';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_guard_skill_verification_fields
  before update on public.skill_progress
  for each row execute function public.guard_skill_verification_fields();

-- Student submits or resubmits a submission version atomically
create or replace function public.submit_submission_version(
  p_submission_id uuid,
  p_explanation text
)
returns public.submissions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions;
  v_next_version integer;
  v_next_status public.submission_status;
  v_prof_id uuid;
begin
  if length(trim(coalesce(p_explanation, ''))) < 10 then
    raise exception 'Submission explanation must be at least 10 characters';
  end if;

  select * into v_sub
  from public.submissions
  where id = p_submission_id
  for update;

  if not found then
    raise exception 'Submission not found';
  end if;

  if v_sub.student_id <> auth.uid() then
    raise exception 'Not authorized to submit this record';
  end if;

  if v_sub.status = 'draft' then
    v_next_status := 'submitted';
    v_next_version := 1;
  elsif v_sub.status = 'revision_requested' then
    v_next_status := 'resubmitted';
    v_next_version := v_sub.current_version + 1;
  else
    raise exception 'Invalid submission transition from %', v_sub.status;
  end if;

  insert into public.submission_versions (submission_id, version_number, explanation)
  values (p_submission_id, v_next_version, trim(p_explanation))
  on conflict (submission_id, version_number)
  do update set explanation = excluded.explanation
  where v_sub.status = 'draft';

  update public.submissions
  set status = v_next_status,
      current_version = v_next_version,
      submitted_at = timezone('utc', now())
  where id = p_submission_id
  returning * into v_sub;

  select professor_id into v_prof_id
  from public.mentor_assignments
  where student_id = v_sub.student_id
  limit 1;

  if v_prof_id is not null then
    insert into public.notifications (user_id, type, title, preview, related_type, related_id)
    values (
      v_prof_id,
      'submission_reviewed',
      case when v_next_status = 'resubmitted'
        then 'Resubmission ready: ' || v_sub.title
        else 'New submission: ' || v_sub.title
      end,
      left(trim(p_explanation), 140),
      'submission',
      v_sub.id
    );
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'submission_' || v_next_status::text,
    'submission',
    v_sub.id,
    jsonb_build_object('version', v_next_version)
  );

  return v_sub;
end;
$$;

-- Professor moves submission under review or records decision + emits student notification
create or replace function public.review_submission_decision(
  p_submission_id uuid,
  p_decision public.review_decision,
  p_feedback text
)
returns public.reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.submissions;
  v_version_id uuid;
  v_review public.reviews;
  v_new_status public.submission_status;
  v_notif_type public.notification_type;
begin
  if length(trim(coalesce(p_feedback, ''))) < 10 then
    raise exception 'Review feedback must be at least 10 characters';
  end if;

  select * into v_sub
  from public.submissions
  where id = p_submission_id
  for update;

  if not found then
    raise exception 'Submission not found';
  end if;

  if not public.is_professor_of(v_sub.student_id) then
    raise exception 'Not authorized to review this student submission';
  end if;

  if v_sub.status not in ('submitted', 'resubmitted', 'under_review') then
    raise exception 'Submission cannot be reviewed in status %', v_sub.status;
  end if;

  select id into v_version_id
  from public.submission_versions
  where submission_id = p_submission_id
    and version_number = v_sub.current_version;

  if not found then
    raise exception 'Current submission version not found';
  end if;

  v_new_status := case
    when p_decision = 'approved' then 'approved'::public.submission_status
    else 'revision_requested'::public.submission_status
  end;

  v_notif_type := case
    when p_decision = 'approved' then 'submission_approved'::public.notification_type
    else 'revision_requested'::public.notification_type
  end;

  insert into public.reviews (submission_id, submission_version_id, professor_id, decision, feedback)
  values (p_submission_id, v_version_id, auth.uid(), p_decision, trim(p_feedback))
  returning * into v_review;

  update public.submissions
  set status = v_new_status
  where id = p_submission_id;

  insert into public.notifications (user_id, type, title, preview, related_type, related_id)
  values (
    v_sub.student_id,
    v_notif_type,
    case when p_decision = 'approved'
      then 'Submission approved: ' || v_sub.title
      else 'Revision requested: ' || v_sub.title
    end,
    left(trim(p_feedback), 140),
    'submission',
    v_sub.id
  );

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'review_' || p_decision::text,
    'submission',
    v_sub.id,
    jsonb_build_object('review_id', v_review.id, 'version', v_sub.current_version)
  );

  return v_review;
end;
$$;

-- Professor explicitly verifies a skill with rationale
create or replace function public.verify_student_skill(
  p_student_id uuid,
  p_skill_id uuid,
  p_verified_level public.skill_level,
  p_rationale text
)
returns public.skill_progress
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.skill_progress;
  v_skill_name text;
begin
  if not public.is_professor_of(p_student_id) then
    raise exception 'Not authorized to verify skills for this student';
  end if;

  if length(trim(coalesce(p_rationale, ''))) < 10 then
    raise exception 'Verification rationale must be at least 10 characters';
  end if;

  select name into v_skill_name from public.skills where id = p_skill_id;
  if not found then
    raise exception 'Skill not found';
  end if;

  insert into public.skill_progress (student_id, skill_id, verified_level, verified_by, rationale, verified_at)
  values (p_student_id, p_skill_id, p_verified_level, auth.uid(), trim(p_rationale), timezone('utc', now()))
  on conflict (student_id, skill_id)
  do update set
    verified_level = excluded.verified_level,
    verified_by = excluded.verified_by,
    rationale = excluded.rationale,
    verified_at = excluded.verified_at
  returning * into v_row;

  insert into public.notifications (user_id, type, title, preview, related_type, related_id)
  values (
    p_student_id,
    'new_feedback',
    'Skill assessed: ' || v_skill_name,
    'Verified level set to ' || p_verified_level::text || ' — ' || left(trim(p_rationale), 100),
    'skill',
    p_skill_id
  );

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'skill_verified',
    'skill_progress',
    v_row.id,
    jsonb_build_object('student_id', p_student_id, 'skill_id', p_skill_id, 'verified_level', p_verified_level)
  );

  return v_row;
end;
$$;

-- Professor assesses a milestone
create or replace function public.assess_milestone(
  p_milestone_id uuid,
  p_student_id uuid,
  p_status public.milestone_status,
  p_feedback text
)
returns public.milestone_reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  v_review public.milestone_reviews;
  v_title text;
begin
  if not public.is_professor_of(p_student_id) then
    raise exception 'Not authorized to assess milestones for this student';
  end if;

  if length(trim(coalesce(p_feedback, ''))) < 10 then
    raise exception 'Milestone feedback must be at least 10 characters';
  end if;

  select title into v_title from public.milestones where id = p_milestone_id;
  if not found then
    raise exception 'Milestone not found';
  end if;

  insert into public.milestone_reviews (milestone_id, student_id, professor_id, status, feedback)
  values (p_milestone_id, p_student_id, auth.uid(), p_status, trim(p_feedback))
  returning * into v_review;

  insert into public.notifications (user_id, type, title, preview, related_type, related_id)
  values (
    p_student_id,
    'milestone_update',
    'Milestone updated: ' || v_title,
    left(trim(p_feedback), 140),
    'milestone',
    p_milestone_id
  );

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'milestone_assessed',
    'milestone',
    p_milestone_id,
    jsonb_build_object('student_id', p_student_id, 'status', p_status)
  );

  return v_review;
end;
$$;
