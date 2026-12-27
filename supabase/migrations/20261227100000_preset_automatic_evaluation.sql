begin;

-- Self-serve preset programs are evaluated by rules only. Coach-authored
-- programs keep the existing automatic-then-Coach workflow.

alter table public.training_programs
  add column evaluation_mode text not null default 'COACH'
    check (evaluation_mode in ('COACH', 'AUTOMATIC'));

-- evaluation_mode is deliberately absent from the column grants, so only
-- SECURITY DEFINER preset functions can set it.

alter table public.training_programs disable trigger user;
update public.training_programs program
set evaluation_mode = 'AUTOMATIC'
where exists (
  select 1 from public.half_marathon_preset_requests selection
  where selection.program_id = program.id and selection.status = 'SELECTED'
);
alter table public.training_programs enable trigger user;

alter table public.claim_validations
  drop constraint claim_validations_automatic_result_check,
  add constraint claim_validations_automatic_result_check
    check (automatic_result in ('VERIFIED', 'PARTIAL', 'NEEDS_REVIEW', 'REJECTED'));

create function public.evaluate_preset_claim_internal(p_claim_id uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_prescription_id uuid;
  v_validation_id uuid;
  v_expected_sport text;
  v_distance_m bigint;
  v_duration_sec bigint;
  v_target_distance_m bigint;
  v_target_duration_sec bigint;
  v_component_count integer;
  v_structure text;
  v_order integer := 1;
  v_check text;
  v_worst integer := 0;
  v_result text;
begin
  select claim.prescription_id,
    case when prescription.training_menu = 'STRENGTH' then 'STRENGTH_TRAINING' else 'RUNNING' end
  into v_prescription_id, v_expected_sport
  from public.training_claims claim
  join public.training_prescriptions prescription on prescription.id = claim.prescription_id
  where claim.id = p_claim_id and claim.status = 'SUBMITTED'
  for update of claim;
  if v_prescription_id is null then
    raise exception 'Submitted claim was not found' using errcode = 'P0002';
  end if;

  select id into v_validation_id from public.claim_validations where claim_id = p_claim_id;
  if v_validation_id is not null then
    return v_validation_id;
  end if;

  select sum(activity.distance_m), sum(activity.duration_sec)
  into v_distance_m, v_duration_sec
  from public.claim_activities evidence
  join public.activities activity on activity.id = evidence.activity_id
  where evidence.claim_id = p_claim_id and activity.sport_type = v_expected_sport;

  select count(*)::integer, sum(target_distance_m), sum(target_duration_sec),
    string_agg(distinct component_type, ', ') filter (where component_type in ('INTERVAL', 'TEMPO'))
  into v_component_count, v_target_distance_m, v_target_duration_sec, v_structure
  from public.prescription_components
  where prescription_id = v_prescription_id;

  insert into public.claim_validations (claim_id, automatic_result, result)
  values (p_claim_id, 'VERIFIED', 'VERIFIED')
  returning id into v_validation_id;

  insert into public.validation_checks
    (validation_id, sequence_order, check_type, target_text, actual_text, result, message)
  values (v_validation_id, v_order, 'SPORT_COMPATIBILITY', v_expected_sport, v_expected_sport,
    'PASS', 'All selected evidence uses the expected activity category.');

  if v_target_distance_m > 0 then
    -- 90% and above passes, 50% and above is partial, anything lower fails.
    v_check := case
      when coalesce(v_distance_m, 0) * 10 >= v_target_distance_m * 9 then 'PASS'
      when coalesce(v_distance_m, 0) * 2 >= v_target_distance_m then 'PARTIAL'
      else 'FAIL'
    end;
    v_worst := greatest(v_worst, case v_check when 'PASS' then 0 when 'PARTIAL' then 1 else 2 end);
    v_order := v_order + 1;
    insert into public.validation_checks
      (validation_id, sequence_order, check_type, target_value, actual_value, unit, result, message)
    values (v_validation_id, v_order,
      case when v_component_count > 1 then 'TOTAL_DISTANCE' else 'DISTANCE' end,
      v_target_distance_m, coalesce(v_distance_m, 0), 'METER', v_check,
      case v_check
        when 'PASS' then 'Distance reaches at least 90% of the target.'
        when 'PARTIAL' then 'Distance is between 50% and 90% of the target.'
        else 'Distance is below 50% of the target.'
      end);
  end if;

  if v_target_duration_sec > 0 then
    v_check := case
      when coalesce(v_duration_sec, 0) * 10 >= v_target_duration_sec * 9 then 'PASS'
      when coalesce(v_duration_sec, 0) * 2 >= v_target_duration_sec then 'PARTIAL'
      else 'FAIL'
    end;
    v_worst := greatest(v_worst, case v_check when 'PASS' then 0 when 'PARTIAL' then 1 else 2 end);
    v_order := v_order + 1;
    insert into public.validation_checks
      (validation_id, sequence_order, check_type, target_value, actual_value, unit, result, message)
    values (v_validation_id, v_order, 'DURATION',
      v_target_duration_sec, coalesce(v_duration_sec, 0), 'SECOND', v_check,
      case v_check
        when 'PASS' then 'Duration reaches at least 90% of the target.'
        when 'PARTIAL' then 'Duration is between 50% and 90% of the target.'
        else 'Duration is below 50% of the target.'
      end);
  end if;

  if v_structure is not null then
    v_order := v_order + 1;
    insert into public.validation_checks
      (validation_id, sequence_order, check_type, target_text, actual_text, result, message)
    values (v_validation_id, v_order, 'COMPONENT_STRUCTURE', v_structure, 'Not evaluated', 'INFO',
      'Session structure is guidance only. The result is based on the totals.');
  end if;

  v_result := case v_worst when 0 then 'VERIFIED' when 1 then 'PARTIAL' else 'REJECTED' end;
  update public.claim_validations
  set automatic_result = v_result, result = v_result
  where id = v_validation_id;
  return v_validation_id;
end;
$$;

revoke execute on function public.evaluate_preset_claim_internal(uuid)
  from public, anon, authenticated;

create or replace function public.create_automatic_claim_validation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1
    from public.training_prescriptions prescription
    join public.training_weeks week on week.id = prescription.training_week_id
    join public.training_programs program on program.id = week.training_program_id
    where prescription.id = new.prescription_id and program.evaluation_mode = 'AUTOMATIC'
  ) then
    perform public.evaluate_preset_claim_internal(new.id);
  else
    perform public.evaluate_training_claim_internal(new.id);
  end if;
  return new;
end;
$$;

-- A submitted claim is immutable and a session accepts one claim, so evidence a
-- preset program cannot score is refused while the claim is still a draft.
create function public.guard_preset_claim_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_scheduled date;
  v_sport text;
  v_needs_distance boolean;
  v_needs_duration boolean;
begin
  select prescription.scheduled_date,
    case when prescription.training_menu = 'STRENGTH' then 'STRENGTH_TRAINING' else 'RUNNING' end,
    exists (select 1 from public.prescription_components component
      where component.prescription_id = prescription.id and component.target_distance_m is not null),
    exists (select 1 from public.prescription_components component
      where component.prescription_id = prescription.id and component.target_duration_sec is not null)
  into v_scheduled, v_sport, v_needs_distance, v_needs_duration
  from public.training_prescriptions prescription
  join public.training_weeks week on week.id = prescription.training_week_id
  join public.training_programs program on program.id = week.training_program_id
  where prescription.id = new.prescription_id and program.evaluation_mode = 'AUTOMATIC';

  if v_scheduled is null then
    return new;
  end if;

  if exists (
    select 1 from public.claim_activities evidence
    join public.activities activity on activity.id = evidence.activity_id
    where evidence.claim_id = new.id and activity.sport_type <> v_sport
  ) then
    raise exception 'PRESET_EVIDENCE_SPORT' using errcode = '23514';
  end if;
  if exists (
    select 1 from public.claim_activities evidence
    join public.activities activity on activity.id = evidence.activity_id
    where evidence.claim_id = new.id
      and ((v_needs_distance and activity.distance_m is null)
        or (v_needs_duration and activity.duration_sec is null))
  ) then
    raise exception 'PRESET_EVIDENCE_METRIC' using errcode = '23514';
  end if;
  -- Activity dates follow the application's operating timezone.
  if exists (
    select 1 from public.claim_activities evidence
    join public.activities activity on activity.id = evidence.activity_id
    where evidence.claim_id = new.id
      and abs((activity.started_at at time zone 'Asia/Jakarta')::date - v_scheduled) > 1
  ) then
    raise exception 'PRESET_EVIDENCE_DATE' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_preset_claim_submission()
  from public, anon, authenticated;

create trigger training_claims_guard_preset_submission
before update of status on public.training_claims
for each row when (old.status = 'DRAFT' and new.status = 'SUBMITTED')
execute function public.guard_preset_claim_submission();

-- Preset claims no longer enter any Coach queue.
create or replace function public.can_review_training_claim(p_claim_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1
    from public.training_claims claim
    join public.training_prescriptions prescription on prescription.id = claim.prescription_id
    join public.training_weeks week on week.id = prescription.training_week_id
    join public.training_programs program on program.id = week.training_program_id
    where claim.id = p_claim_id
      and claim.status = 'SUBMITTED'
      and (
        public.has_role('ADMIN')
        or (
          public.has_role('COACH')
          and program.created_by = auth.uid()
          and program.evaluation_mode = 'COACH'
        )
      )
  );
$$;

-- A preset program has no Coach, so the Athlete closes it.
create function public.cancel_own_preset_program(p_program_id uuid, p_reason text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_reason text := coalesce(nullif(trim(p_reason), ''), 'Cancelled by the athlete');
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access required' using errcode = '42501';
  end if;
  if length(v_reason) > 1000 then
    raise exception 'Cancellation reason is too long' using errcode = '22023';
  end if;
  perform 1
  from public.training_programs program
  join public.athlete_race_goals goal on goal.id = program.race_goal_id
  where program.id = p_program_id and program.status = 'PUBLISHED'
    and program.evaluation_mode = 'AUTOMATIC' and goal.athlete_id = auth.uid()
  for update of program;
  if not found then
    raise exception 'Program cancellation is unavailable' using errcode = '42501';
  end if;

  update public.training_program_cancellation_requests
  set status = 'APPROVED', reviewed_by = auth.uid(), reviewed_at = now()
  where training_program_id = p_program_id and status = 'PENDING';

  update public.training_programs
  set status = 'CANCELLED', cancelled_at = now(), cancelled_by = auth.uid(),
    cancellation_reason = v_reason
  where id = p_program_id;
  return p_program_id;
end;
$$;

create function public.complete_own_preset_race_goal(p_race_goal_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_race_date date;
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access required' using errcode = '42501';
  end if;
  select race.event_date into v_race_date
  from public.athlete_race_goals goal
  join public.races race on race.id = goal.race_id
  where goal.id = p_race_goal_id and goal.athlete_id = auth.uid() and goal.status = 'ACTIVE'
  for update of goal;
  if v_race_date is null
    or not exists (
      select 1 from public.training_programs program
      where program.race_goal_id = p_race_goal_id
        and program.evaluation_mode = 'AUTOMATIC' and program.status = 'PUBLISHED'
    )
    or exists (
      select 1 from public.training_programs program
      where program.race_goal_id = p_race_goal_id
        and program.evaluation_mode = 'COACH' and program.status in ('DRAFT', 'PUBLISHED')
    )
  then
    raise exception 'Race goal completion is unavailable' using errcode = '42501';
  end if;
  if (now() at time zone 'Asia/Jakarta')::date < v_race_date then
    raise exception 'Race goal cannot be completed before race day' using errcode = '23514';
  end if;

  update public.athlete_race_goals
  set status = 'COMPLETED', completed_at = now(), completed_by = auth.uid()
  where id = p_race_goal_id;
  return p_race_goal_id;
end;
$$;

revoke execute on function public.cancel_own_preset_program(uuid, text) from public, anon;
grant execute on function public.cancel_own_preset_program(uuid, text) to authenticated;
revoke execute on function public.complete_own_preset_race_goal(uuid) from public, anon;
grant execute on function public.complete_own_preset_race_goal(uuid) to authenticated;

-- A preset program has no Coach, so the publication notice must not name one.
create or replace function public.notify_program_publication()
returns trigger language plpgsql security definer set search_path = '' as $$
declare athlete_id uuid;
begin
  if old.status = 'DRAFT' and new.status = 'PUBLISHED' then
    select goal.athlete_id into athlete_id from public.athlete_race_goals goal where goal.id = new.race_goal_id;
    if athlete_id is not null then
      insert into public.notifications(recipient_user_id, type, event_key, title, body, target_path)
      values (athlete_id, 'PROGRAM_PUBLISHED', 'program-published:' || new.id,
        'Your training program is ready',
        case when new.evaluation_mode = 'AUTOMATIC' then 'Your self-serve training plan is ready.'
          else 'Your coach has published your training program.' end,
        '/dashboard/training/' || new.id)
      on conflict (event_key) do nothing;
    end if;
  end if;
  return new;
end;
$$;

-- Re-score preset claims still waiting for a Coach.
do $$
declare
  v_claim_id uuid;
begin
  for v_claim_id in
    select validation.claim_id
    from public.claim_validations validation
    join public.training_claims claim on claim.id = validation.claim_id
    join public.training_prescriptions prescription on prescription.id = claim.prescription_id
    join public.training_weeks week on week.id = prescription.training_week_id
    join public.training_programs program on program.id = week.training_program_id
    where program.evaluation_mode = 'AUTOMATIC'
      and validation.evaluation_source = 'AUTOMATIC'
      and validation.result = 'NEEDS_REVIEW'
  loop
    delete from public.validation_checks where validation_id in (
      select id from public.claim_validations where claim_id = v_claim_id);
    delete from public.claim_validations where claim_id = v_claim_id;
    perform public.evaluate_preset_claim_internal(v_claim_id);
  end loop;
end;
$$;

commit;
