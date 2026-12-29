-- Product decision: a run shown from Strava can prefill a form. What the athlete
-- confirms is saved as their own training record, with a link back to Strava.
-- This goes beyond the seven-day cache of Strava API Policy 6.2; see
-- docs/04-features/strava-compliance.md for the risk this accepts.
begin;

alter table public.activities
  add column strava_reference_id text,
  add constraint activities_strava_reference_check
    check (strava_reference_id is null or (source = 'MANUAL' and strava_reference_id ~ '^[0-9]+$'));

create unique index activities_strava_reference_unique_idx
  on public.activities (athlete_id, strava_reference_id);

create or replace function public.protect_submitted_activity_evidence()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(current_setting('prograce.strava_redaction', true), '') = 'on'
    and (old.source = 'STRAVA' or old.strava_reference_id is not null or old.strava_redacted_at is not null)
  then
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

-- The cached Strava row is never evidence; only the confirmed record is.
create or replace function public.keep_strava_evidence_private()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.activities where id = new.activity_id and source = 'STRAVA') then
    raise exception 'STRAVA_EVIDENCE_PRIVATE' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function public.confirm_strava_activity(
  p_activity_id uuid, p_distance_m integer, p_duration_sec integer, p_rpe smallint, p_notes text
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  cached public.activities;
  confirmed uuid;
begin
  select * into cached from public.activities
  where id = p_activity_id and athlete_id = auth.uid() and source = 'STRAVA' and strava_redacted_at is null;
  if cached.id is null then
    raise exception 'Strava activity is unavailable' using errcode = '42501';
  end if;
  if p_distance_m is null or p_distance_m not between 1 and 1000000
    or p_duration_sec is null or p_duration_sec not between 1 and 604800
    or p_rpe is null or p_rpe not between 1 and 10
    or length(coalesce(p_notes, '')) > 4000
  then
    raise exception 'Distance, duration and RPE are required' using errcode = '22023';
  end if;

  select id into confirmed from public.activities
  where athlete_id = auth.uid() and strava_reference_id = cached.external_activity_id;
  if confirmed is not null then
    return confirmed;
  end if;

  insert into public.activities (
    athlete_id, name, sport_type, started_at, distance_m, duration_sec, rpe, notes, source, strava_reference_id
  ) values (
    cached.athlete_id, case when cached.sport_type = 'RUNNING' then 'Run' else 'Activity' end,
    cached.sport_type, cached.started_at, p_distance_m, p_duration_sec, p_rpe,
    nullif(trim(p_notes), ''), 'MANUAL', cached.external_activity_id
  ) returning id into confirmed;
  return confirmed;
end;
$$;

-- Sessions that lost their Strava numbers: the athlete types them in again.
create function public.refill_removed_activity(
  p_activity_id uuid, p_distance_m integer, p_duration_sec integer, p_rpe smallint
)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  target public.activities;
begin
  select * into target from public.activities
  where id = p_activity_id and athlete_id = auth.uid()
    and strava_redacted_at is not null and distance_m is null
  for update;
  if target.id is null then
    raise exception 'This record cannot be refilled' using errcode = '42501';
  end if;
  if p_distance_m is null or p_distance_m not between 1 and 1000000
    or p_duration_sec is null or p_duration_sec not between 1 and 604800
    or p_rpe is null or p_rpe not between 1 and 10
  then
    raise exception 'Distance, duration and RPE are required' using errcode = '22023';
  end if;

  perform set_config('prograce.strava_redaction', 'on', true);
  update public.activities
  set source = 'MANUAL', external_activity_id = null, raw_data = null,
      name = 'Entered by athlete',
      sport_type = coalesce((
        select case when prescription.training_menu = 'STRENGTH' then 'STRENGTH_TRAINING' else 'RUNNING' end
        from public.claim_activities evidence
        join public.training_claims claim on claim.id = evidence.claim_id
        join public.training_prescriptions prescription on prescription.id = claim.prescription_id
        where evidence.activity_id = target.id
        limit 1
      ), 'RUNNING'),
      distance_m = p_distance_m, duration_sec = p_duration_sec, rpe = p_rpe
  where id = target.id;
  perform set_config('prograce.strava_redaction', '', true);
  return true;
end;
$$;

-- Disconnect, revocation or a deletion at Strava also blanks confirmed records.
create function public.redact_confirmed_strava_runs(p_athlete_id uuid, p_reference_id text default null)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  targets uuid[];
begin
  select coalesce(array_agg(id), '{}') into targets
  from public.activities
  where athlete_id = p_athlete_id and strava_reference_id is not null
    and (p_reference_id is null or strava_reference_id = p_reference_id);
  if cardinality(targets) = 0 then
    return 0;
  end if;

  update public.validation_checks check_row
  set actual_value = null, actual_text = null
  from public.claim_validations validation
  join public.claim_activities evidence on evidence.claim_id = validation.claim_id
  where check_row.validation_id = validation.id and evidence.activity_id = any(targets);

  delete from public.claim_activities evidence
  using public.training_claims claim
  where claim.id = evidence.claim_id and claim.status = 'DRAFT' and evidence.activity_id = any(targets);

  perform set_config('prograce.strava_redaction', 'on', true);
  delete from public.activities activity
  where activity.id = any(targets)
    and not exists (select 1 from public.claim_activities evidence where evidence.activity_id = activity.id);
  update public.activities
  set name = 'Strava data removed', distance_m = null, duration_sec = null,
      strava_reference_id = null, strava_redacted_at = now()
  where id = any(targets);
  perform set_config('prograce.strava_redaction', '', true);
  return cardinality(targets);
end;
$$;

create or replace function public.delete_strava_data(p_athlete_id uuid, p_reason text)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  removed integer;
begin
  select public.redact_strava_activities(coalesce(array_agg(id), '{}')) into removed
  from public.activities
  where athlete_id = p_athlete_id and source = 'STRAVA' and strava_redacted_at is null;
  removed := removed + public.redact_confirmed_strava_runs(p_athlete_id);

  insert into public.strava_deletion_log (athlete_id, reason, removed_count)
  values (p_athlete_id, p_reason, removed);
  return removed;
end;
$$;

revoke execute on function public.confirm_strava_activity(uuid, integer, integer, smallint, text) from public, anon;
grant execute on function public.confirm_strava_activity(uuid, integer, integer, smallint, text) to authenticated;
revoke execute on function public.refill_removed_activity(uuid, integer, integer, smallint) from public, anon;
grant execute on function public.refill_removed_activity(uuid, integer, integer, smallint) to authenticated;
revoke execute on function public.redact_confirmed_strava_runs(uuid, text) from public, anon, authenticated;
grant execute on function public.redact_confirmed_strava_runs(uuid, text) to service_role;

commit;
