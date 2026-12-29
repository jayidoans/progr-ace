-- Strava API Policy (effective 1 June 2026) compliance. See docs/04-features/strava-compliance.md.
-- * Strava Data is shown only to the athlete it belongs to (2.3, 6.1, 6.2).
-- * Strava Data is kept for at most seven days (6.2).
-- * Disconnect, revocation and deletions at Strava remove it (6.3, 7.4).
begin;

alter table public.activities
  add column strava_fetched_at timestamptz,
  add column strava_redacted_at timestamptz;

create index activities_strava_retention_idx on public.activities (strava_fetched_at)
  where source = 'STRAVA' and strava_redacted_at is null;

create function public.stamp_strava_fetched_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.source = 'STRAVA' and new.strava_fetched_at is null then
    new.strava_fetched_at := now();
  end if;
  return new;
end;
$$;

create trigger activities_stamp_strava_fetched_at
before insert on public.activities
for each row execute function public.stamp_strava_fetched_at();

-- Redaction is the only change allowed to submitted evidence, and only from the
-- security definer function below, which sets the transaction-local flag.
create or replace function public.protect_submitted_activity_evidence()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(current_setting('prograce.strava_redaction', true), '') = 'on' and old.source = 'STRAVA' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if exists (
    select 1
    from public.claim_activities ca
    join public.training_claims tc on tc.id = ca.claim_id
    where ca.activity_id = old.id and tc.status = 'SUBMITTED'
  ) then
    raise exception 'Submitted activity evidence is immutable' using errcode = '23514';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create function public.redact_strava_activities(p_ids uuid[])
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  targets uuid[];
begin
  select coalesce(array_agg(id), '{}') into targets
  from public.activities
  where id = any(p_ids) and source = 'STRAVA' and strava_redacted_at is null;

  if cardinality(targets) = 0 then
    return 0;
  end if;

  -- Numbers derived from Strava Data are Strava Data too.
  update public.validation_checks check_row
  set actual_value = null, actual_text = null
  from public.claim_validations validation
  join public.claim_activities evidence on evidence.claim_id = validation.claim_id
  where check_row.validation_id = validation.id
    and evidence.activity_id = any(targets);

  delete from public.claim_activities evidence
  using public.training_claims claim
  where claim.id = evidence.claim_id and claim.status = 'DRAFT'
    and evidence.activity_id = any(targets);

  perform set_config('prograce.strava_redaction', 'on', true);

  delete from public.activities activity
  where activity.id = any(targets)
    and not exists (select 1 from public.claim_activities evidence where evidence.activity_id = activity.id);

  -- A submitted session keeps an empty record, so its history stays intact.
  -- The athlete's own notes and RPE remain; everything from Strava goes.
  update public.activities activity
  set name = 'Strava data removed',
      sport_type = 'OTHER',
      started_at = coalesce((
        select prescription.scheduled_date::timestamp at time zone 'Asia/Jakarta'
        from public.claim_activities evidence
        join public.training_claims claim on claim.id = evidence.claim_id
        join public.training_prescriptions prescription on prescription.id = claim.prescription_id
        where evidence.activity_id = activity.id
        limit 1
      ), activity.created_at),
      distance_m = null,
      duration_sec = null,
      average_hr_bpm = null,
      max_hr_bpm = null,
      elevation_gain_m = null,
      raw_data = '{}'::jsonb,
      external_activity_id = 'redacted-' || activity.id::text,
      strava_redacted_at = now()
  where activity.id = any(targets);

  perform set_config('prograce.strava_redaction', '', true);
  return cardinality(targets);
end;
$$;

create function public.purge_expired_strava_data()
returns integer language sql security definer set search_path = ''
as $$
  select public.redact_strava_activities(coalesce(array_agg(id), '{}'))
  from (
    select id from public.activities
    where source = 'STRAVA' and strava_redacted_at is null
      and strava_fetched_at < now() - interval '7 days'
    order by strava_fetched_at
    limit 500
  ) expired;
$$;

create table public.strava_deletion_log (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('DISCONNECT', 'REVOKED')),
  removed_count integer not null,
  completed_at timestamptz not null default now()
);
alter table public.strava_deletion_log enable row level security;
revoke all on table public.strava_deletion_log from public, anon, authenticated;
grant select on table public.strava_deletion_log to authenticated;
grant all on table public.strava_deletion_log to service_role;
create policy strava_deletion_log_select_own on public.strava_deletion_log
for select to authenticated using (athlete_id = (select auth.uid()));

create function public.delete_strava_data(p_athlete_id uuid, p_reason text)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  removed integer;
begin
  select public.redact_strava_activities(coalesce(array_agg(id), '{}')) into removed
  from public.activities
  where athlete_id = p_athlete_id and source = 'STRAVA' and strava_redacted_at is null;

  insert into public.strava_deletion_log (athlete_id, reason, removed_count)
  values (p_athlete_id, p_reason, removed);
  return removed;
end;
$$;

create table public.strava_consents (
  athlete_id uuid primary key references public.profiles (id) on delete cascade,
  version text not null check (length(version) between 1 and 32),
  consented_at timestamptz not null default now()
);
alter table public.strava_consents enable row level security;
revoke all on table public.strava_consents from public, anon, authenticated;
grant select on table public.strava_consents to authenticated;
grant all on table public.strava_consents to service_role;
create policy strava_consents_select_own on public.strava_consents
for select to authenticated using (athlete_id = (select auth.uid()));

create function public.record_strava_consent(p_version text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access is required' using errcode = '42501';
  end if;
  insert into public.strava_consents (athlete_id, version)
  values (auth.uid(), p_version)
  on conflict (athlete_id) do update set version = excluded.version, consented_at = now();
end;
$$;

-- Events Strava pushes to the webhook. Server only: no browser policy.
create table public.strava_webhook_events (
  id bigint generated always as identity primary key,
  object_type text not null check (object_type in ('activity', 'athlete')),
  object_id bigint not null,
  aspect_type text not null check (aspect_type in ('create', 'update', 'delete')),
  owner_id bigint not null,
  revoked boolean not null default false,
  attempts integer not null default 0,
  received_at timestamptz not null default now()
);
alter table public.strava_webhook_events enable row level security;
revoke all on table public.strava_webhook_events from public, anon, authenticated;
grant all on table public.strava_webhook_events to service_role;

-- Coaches and administrators never see Strava Data.
create function public.is_strava_activity(p_activity_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.activities where id = p_activity_id and source = 'STRAVA');
$$;

drop policy "activities_select_program_reviewer" on public.activities;
create policy "activities_select_program_reviewer" on public.activities
for select to authenticated using (source <> 'STRAVA' and public.can_review_activity_evidence(id));

drop policy "claim_activities_select_program_reviewer" on public.claim_activities;
create policy "claim_activities_select_program_reviewer" on public.claim_activities
for select to authenticated using (
  public.can_review_training_claim(claim_id) and not public.is_strava_activity(activity_id)
);

-- So Strava activities can only support sessions scored for the athlete alone.
create function public.keep_strava_evidence_private()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.activities where id = new.activity_id and source = 'STRAVA')
    and not exists (
      select 1
      from public.training_claims claim
      join public.training_prescriptions prescription on prescription.id = claim.prescription_id
      join public.training_weeks week on week.id = prescription.training_week_id
      join public.training_programs program on program.id = week.training_program_id
      where claim.id = new.claim_id and program.evaluation_mode = 'AUTOMATIC'
    )
  then
    raise exception 'STRAVA_EVIDENCE_PRIVATE' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger claim_activities_keep_strava_private
before insert on public.claim_activities
for each row execute function public.keep_strava_evidence_private();

-- Existing coached sessions: drop derived Strava numbers and unsubmitted links.
update public.validation_checks check_row
set actual_value = null, actual_text = null
from public.claim_validations validation
join public.training_claims claim on claim.id = validation.claim_id
join public.training_prescriptions prescription on prescription.id = claim.prescription_id
join public.training_weeks week on week.id = prescription.training_week_id
join public.training_programs program on program.id = week.training_program_id
where check_row.validation_id = validation.id
  and program.evaluation_mode = 'COACH'
  and exists (
    select 1 from public.claim_activities evidence
    join public.activities activity on activity.id = evidence.activity_id
    where evidence.claim_id = claim.id and activity.source = 'STRAVA'
  );

delete from public.claim_activities evidence
using public.activities activity, public.training_claims claim,
  public.training_prescriptions prescription, public.training_weeks week, public.training_programs program
where activity.id = evidence.activity_id and activity.source = 'STRAVA'
  and claim.id = evidence.claim_id and claim.status = 'DRAFT'
  and prescription.id = claim.prescription_id and week.id = prescription.training_week_id
  and program.id = week.training_program_id and program.evaluation_mode = 'COACH';

-- Age of already-stored rows is counted from their last sync.
set local prograce.strava_redaction = 'on';
update public.activities set strava_fetched_at = updated_at where source = 'STRAVA';
set local prograce.strava_redaction = '';

revoke execute on function public.stamp_strava_fetched_at() from public, anon, authenticated;
revoke execute on function public.keep_strava_evidence_private() from public, anon, authenticated;
revoke execute on function public.redact_strava_activities(uuid[]) from public, anon, authenticated;
revoke execute on function public.purge_expired_strava_data() from public, anon, authenticated;
revoke execute on function public.delete_strava_data(uuid, text) from public, anon, authenticated;
grant execute on function public.redact_strava_activities(uuid[]) to service_role;
grant execute on function public.purge_expired_strava_data() to service_role;
grant execute on function public.delete_strava_data(uuid, text) to service_role;
revoke execute on function public.record_strava_consent(text) from public, anon;
grant execute on function public.record_strava_consent(text) to authenticated;
revoke execute on function public.is_strava_activity(uuid) from public, anon;
grant execute on function public.is_strava_activity(uuid) to authenticated;

-- activity:read (which honours "Only You") is now enough; older read_all grants still work.
CREATE OR REPLACE FUNCTION public.claim_strava_activity_sync(p_athlete_id uuid, p_lock_token uuid, p_lease_seconds integer DEFAULT 60)
 RETURNS TABLE(sync_state text, activity_sync_cursor_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  connection public.strava_connections;
  current_hour timestamptz := date_trunc('hour', now() at time zone 'UTC') at time zone 'UTC';
  attempts_this_hour smallint;
begin
  if p_athlete_id is null or p_lock_token is null
    or p_lease_seconds < 15 or p_lease_seconds > 120
  then
    raise exception 'Activity sync lease parameters are invalid' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.user_roles
    join public.roles on roles.id = user_roles.role_id
    where user_roles.user_id = p_athlete_id
      and roles.name = 'ATHLETE'
  ) then
    raise exception 'Athlete profile is required' using errcode = '42501';
  end if;

  select * into connection
  from public.strava_connections
  where athlete_id = p_athlete_id
  for update;

  if connection.id is null then
    return query select 'MISSING'::text, null::timestamptz;
    return;
  end if;

  if connection.connection_status <> 'CONNECTED'
    or not (connection.granted_scopes && array['activity:read', 'activity:read_all'])
  then
    return query select 'REAUTH_REQUIRED'::text, connection.activity_sync_cursor_at;
    return;
  end if;

  if connection.sync_locked_until is not null and connection.sync_locked_until > now() then
    return query select 'BUSY'::text, connection.activity_sync_cursor_at;
    return;
  end if;

  attempts_this_hour := case
    when connection.activity_sync_hour_started_at = current_hour
      then connection.activity_sync_attempt_count
    else 0
  end;

  if attempts_this_hour >= 2 then
    update public.strava_connections
    set activity_sync_status = 'RATE_LIMITED',
        last_sync_error_code = 'hourly_sync_limit',
        sync_lock_token = null,
        sync_locked_until = null
    where id = connection.id;

    return query select 'RATE_LIMITED'::text, connection.activity_sync_cursor_at;
    return;
  end if;

  update public.strava_connections
  set activity_sync_status = 'SYNCING',
      last_sync_attempt_at = now(),
      last_sync_error_code = null,
      activity_sync_hour_started_at = current_hour,
      activity_sync_attempt_count = attempts_this_hour + 1,
      sync_lock_token = p_lock_token,
      sync_locked_until = now() + make_interval(secs => p_lease_seconds)
  where id = connection.id;

  return query select 'ACQUIRED'::text, connection.activity_sync_cursor_at;
end;
$function$
;

commit;
