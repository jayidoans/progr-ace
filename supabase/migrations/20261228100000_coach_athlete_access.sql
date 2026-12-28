-- Coaches used to read every athlete's profile, race goals and personal races,
-- and could write a program for any of them. Access now exists only for athletes
-- who chose that Coach. Athletes without a Coach, including everyone on a
-- self-serve preset, are visible to no Coach. Admins are unchanged.
begin;

create table public.coach_athletes (
  coach_id uuid not null references public.profiles(id) on delete cascade,
  athlete_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (coach_id, athlete_id),
  constraint coach_athletes_not_self check (coach_id <> athlete_id)
);
create index coach_athletes_athlete_idx on public.coach_athletes(athlete_id);
alter table public.coach_athletes enable row level security;
revoke all on table public.coach_athletes from public, anon, authenticated;
grant select on table public.coach_athletes to authenticated;
create policy coach_athletes_select_participant on public.coach_athletes
  for select to authenticated
  using (athlete_id = (select auth.uid()) or coach_id = (select auth.uid()) or public.has_role('ADMIN'));

-- Keep existing coaching relationships working.
insert into public.coach_athletes (coach_id, athlete_id)
select distinct program.created_by, goal.athlete_id
from public.training_programs program
join public.athlete_race_goals goal on goal.id = program.race_goal_id
join public.user_roles user_role on user_role.user_id = program.created_by
join public.roles role on role.id = user_role.role_id and role.name = 'COACH'
where program.evaluation_mode = 'COACH' and program.status in ('DRAFT', 'PUBLISHED')
  and program.created_by <> goal.athlete_id
on conflict do nothing;

-- A Coach who is also an athlete may always coach themselves.
create function public.coaches_athlete(p_athlete_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and public.has_role('COACH') and (
    p_athlete_id = auth.uid() or exists (
      select 1 from public.coach_athletes link
      where link.coach_id = auth.uid() and link.athlete_id = p_athlete_id
    )
  );
$$;

create function public.coaches_race_goal(p_race_goal_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.athlete_race_goals goal
    where goal.id = p_race_goal_id and public.coaches_athlete(goal.athlete_id)
  );
$$;

-- True for the signed-in athlete's coach-authored program whose author they no
-- longer have as Coach. They may then end it without that person's approval.
create function public.own_program_is_uncoached(p_program_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.training_programs program
    join public.athlete_race_goals goal on goal.id = program.race_goal_id
    where program.id = p_program_id and goal.athlete_id = auth.uid()
      and program.evaluation_mode = 'COACH' and program.created_by <> goal.athlete_id
      and not exists (
        select 1 from public.coach_athletes link
        where link.coach_id = program.created_by and link.athlete_id = goal.athlete_id
      )
      and not exists (
        select 1 from public.user_roles user_role
        join public.roles role on role.id = user_role.role_id
        where user_role.user_id = program.created_by and role.name = 'ADMIN'
      )
  );
$$;

create function public.list_coaches()
returns table (coach_id uuid, full_name text, is_mine boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access required' using errcode = '42501';
  end if;
  return query
  select profile.id, profile.full_name, link.coach_id is not null
  from public.profiles profile
  left join public.coach_athletes link
    on link.coach_id = profile.id and link.athlete_id = auth.uid()
  where profile.id <> auth.uid() and exists (
    select 1 from public.user_roles user_role
    join public.roles role on role.id = user_role.role_id
    where user_role.user_id = profile.id and role.name = 'COACH'
  )
  order by link.coach_id is null, profile.full_name;
end;
$$;

create function public.add_my_coach(p_coach_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.list_coaches() coach where coach.coach_id = p_coach_id) then
    raise exception 'Coach is unavailable' using errcode = '42501';
  end if;
  insert into public.coach_athletes (coach_id, athlete_id)
  values (p_coach_id, auth.uid()) on conflict do nothing;
end;
$$;

create function public.remove_my_coach(p_coach_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access required' using errcode = '42501';
  end if;
  delete from public.coach_athletes
  where coach_id = p_coach_id and athlete_id = auth.uid();
end;
$$;

revoke execute on function public.coaches_athlete(uuid), public.coaches_race_goal(uuid),
  public.own_program_is_uncoached(uuid), public.list_coaches(),
  public.add_my_coach(uuid), public.remove_my_coach(uuid) from public, anon;
grant execute on function public.coaches_athlete(uuid), public.coaches_race_goal(uuid),
  public.own_program_is_uncoached(uuid), public.list_coaches(),
  public.add_my_coach(uuid), public.remove_my_coach(uuid) to authenticated;

-- Reads. Weeks, sessions and requests are filtered through training_programs.
alter policy race_goals_select_training_authors on public.athlete_race_goals
  using (public.has_role('ADMIN') or public.coaches_athlete(athlete_id));
alter policy profiles_select_training_authors on public.profiles
  using (public.has_role('ADMIN') or public.coaches_athlete(id));
alter policy races_select_shared_or_authorized on public.races
  using (not is_personal or created_by = (select auth.uid())
    or public.has_role('ADMIN') or public.coaches_athlete(created_by));

alter policy training_programs_select_author_or_active_history_athlete on public.training_programs
  using (
    public.has_role('ADMIN')
    or (public.has_role('COACH') and created_by = (select auth.uid()) and public.coaches_race_goal(race_goal_id))
    or (status in ('PUBLISHED', 'CANCELLED') and exists (
      select 1 from public.athlete_race_goals goal
      where goal.id = training_programs.race_goal_id and goal.athlete_id = (select auth.uid())
    ))
  );
alter policy training_programs_insert_authors on public.training_programs
  with check (
    created_by = (select auth.uid()) and status = 'DRAFT'
    and (public.has_role('ADMIN') or public.coaches_race_goal(race_goal_id))
  );
alter policy training_programs_update_authors on public.training_programs
  using (public.has_role('ADMIN') or (created_by = (select auth.uid()) and public.coaches_race_goal(race_goal_id)))
  with check (public.has_role('ADMIN') or (created_by = (select auth.uid()) and public.coaches_race_goal(race_goal_id)));
alter policy training_programs_delete_draft_authors on public.training_programs
  using (status = 'DRAFT' and (
    public.has_role('ADMIN') or (created_by = (select auth.uid()) and public.coaches_race_goal(race_goal_id))
  ));

-- Security definer functions bypass the policies above, so each repeats the rule.

CREATE OR REPLACE FUNCTION public.can_manage_progressive_training_program(p_program_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null and exists (
    select 1
    from public.training_programs program
    where program.id = p_program_id
      and program.status = 'PUBLISHED'
      and (
        public.has_role('ADMIN')
        or (public.has_role('COACH') and program.created_by = auth.uid() and public.coaches_race_goal(program.race_goal_id))
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_training_program_cancellation(p_program_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null and exists (
    select 1 from public.training_programs program
    where program.id = p_program_id
      and (public.has_role('ADMIN') or (public.has_role('COACH') and program.created_by = auth.uid() and public.coaches_race_goal(program.race_goal_id)))
  );
$function$;

CREATE OR REPLACE FUNCTION public.can_review_training_week(p_training_week_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null and exists (
    select 1
    from public.training_weeks week
    join public.training_programs program on program.id = week.training_program_id
    where week.id = p_training_week_id
      and (
        public.has_role('ADMIN')
        or (public.has_role('COACH') and program.created_by = auth.uid() and public.coaches_race_goal(program.race_goal_id))
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.can_revise_published_training_week(p_week_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null and exists (
    select 1
    from public.training_weeks week
    join public.training_programs program on program.id = week.training_program_id
    where week.id = p_week_id
      and week.planning_status = 'PUBLISHED'
      and week.end_date >= current_date
      and program.status = 'PUBLISHED'
      and (
        public.has_role('ADMIN')
        or (public.has_role('COACH') and program.created_by = auth.uid() and public.coaches_race_goal(program.race_goal_id))
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.race_result_actor_can_access_goal(p_goal_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null and exists (
    select 1
    from public.athlete_race_goals goal
    where goal.id = p_goal_id
      and (
        goal.athlete_id = auth.uid()
        or public.has_role('ADMIN')
        or (
          public.coaches_athlete(goal.athlete_id)
          and exists (
            select 1
            from public.training_programs program
            where program.race_goal_id = goal.id
              and program.created_by = auth.uid()
          )
        )
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.can_review_training_claim(p_claim_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
          and public.coaches_athlete(claim.athlete_id)
        )
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.complete_coached_race_goal(p_race_goal_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  current_user_id uuid := auth.uid();
  goal_record public.athlete_race_goals;
  race_date date;
  is_admin boolean;
  is_coach boolean;
  owns_program boolean;
begin
  if current_user_id is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;

  select
    coalesce(bool_or(role.name = 'ADMIN'), false),
    coalesce(bool_or(role.name = 'COACH'), false)
  into is_admin, is_coach
  from public.user_roles user_role
  join public.roles role on role.id = user_role.role_id
  where user_role.user_id = current_user_id;

  select goal.*
  into goal_record
  from public.athlete_race_goals goal
  where goal.id = p_race_goal_id
  for update;

  if goal_record.id is null then
    raise exception 'Race goal was not found' using errcode = 'P0002';
  end if;

  select race.event_date
  into race_date
  from public.races race
  where race.id = goal_record.race_id;

  select exists (
    select 1
    from public.training_programs program
    where program.race_goal_id = goal_record.id
      and program.created_by = current_user_id
  ) into owns_program;

  if not is_admin and (
    not is_coach
    or not owns_program
    or not public.coaches_athlete(goal_record.athlete_id)
    or goal_record.athlete_id = current_user_id
  ) then
    raise exception 'Race goal completion is unavailable' using errcode = '42501';
  end if;

  if goal_record.status <> 'ACTIVE' then
    raise exception 'Only an active race goal can be completed' using errcode = '23514';
  end if;

  if current_date < race_date then
    raise exception 'Race goal cannot be completed before race day' using errcode = '23514';
  end if;

  update public.athlete_race_goals
  set status = 'COMPLETED',
      completed_at = now(),
      completed_by = current_user_id
  where id = goal_record.id;

  return goal_record.id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.copy_training_program(p_source_program_id uuid, p_destination_race_goal_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  actor_id uuid := auth.uid();
  is_admin boolean := false;
  is_coach boolean := false;
  source_program public.training_programs;
  destination_goal public.athlete_race_goals;
  new_program_id uuid;
  source_week record;
  new_week_id uuid;
  source_prescription record;
  new_prescription_id uuid;
begin
  if actor_id is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;

  select
    coalesce(bool_or(role.name = 'ADMIN'), false),
    coalesce(bool_or(role.name = 'COACH'), false)
  into is_admin, is_coach
  from public.user_roles user_role
  join public.roles role on role.id = user_role.role_id
  where user_role.user_id = actor_id;

  if not is_admin and not is_coach then
    raise exception 'Only a Coach or Admin can copy a training program' using errcode = '42501';
  end if;

  select * into source_program
  from public.training_programs
  where id = p_source_program_id
  for share;

  if source_program.id is null then
    raise exception 'The source training program was not found' using errcode = 'P0002';
  end if;

  if not is_admin and source_program.created_by <> actor_id then
    raise exception 'The source training program is not available' using errcode = '42501';
  end if;

  select * into destination_goal
  from public.athlete_race_goals
  where id = p_destination_race_goal_id
  for update;

  if destination_goal.id is null then
    raise exception 'The destination race goal was not found' using errcode = 'P0002';
  end if;

  if not is_admin and not public.coaches_athlete(destination_goal.athlete_id) then
    raise exception 'The destination race goal is not available' using errcode = '42501';
  end if;

  if destination_goal.status <> 'ACTIVE' then
    raise exception 'A new training program requires an active race goal' using errcode = '23514';
  end if;

  if source_program.race_goal_id is null
    or not exists (
      select 1
      from public.athlete_race_goals source_goal
      where source_goal.id = source_program.race_goal_id
        and source_goal.race_id = destination_goal.race_id
    )
  then
    raise exception 'The source and destination race goals must belong to the same race' using errcode = '23514';
  end if;

  -- tracking_start_date is intentionally omitted. When M11.3 is present,
  -- its current_date default records destination adoption rather than copying
  -- the source Athlete's execution boundary.
  insert into public.training_programs (
    race_goal_id, name, description, start_date, end_date, created_by, status
  ) values (
    destination_goal.id,
    source_program.name,
    source_program.description,
    source_program.start_date,
    source_program.end_date,
    actor_id,
    'DRAFT'
  ) returning id into new_program_id;

  for source_week in
    select *
    from public.training_weeks
    where training_program_id = source_program.id
    order by week_number, start_date
  loop
    insert into public.training_weeks (
      training_program_id, week_number, phase, start_date, end_date, planning_status
    ) values (
      new_program_id,
      source_week.week_number,
      source_week.phase,
      source_week.start_date,
      source_week.end_date,
      'DRAFT'
    ) returning id into new_week_id;

    for source_prescription in
      select *
      from public.training_prescriptions
      where training_week_id = source_week.id
      order by scheduled_date, created_at, id
    loop
      insert into public.training_prescriptions (
        training_week_id, training_menu, scheduled_date, title, description
      ) values (
        new_week_id,
        source_prescription.training_menu,
        source_prescription.scheduled_date,
        source_prescription.title,
        source_prescription.description
      ) returning id into new_prescription_id;

      insert into public.prescription_components (
        prescription_id, sequence_order, component_type, target_distance_m,
        target_duration_sec, repetitions, distance_per_rep_m,
        recovery_duration_sec, target_pace_min_sec_per_km,
        target_pace_max_sec_per_km, instruction
      )
      select
        new_prescription_id, sequence_order, component_type, target_distance_m,
        target_duration_sec, repetitions, distance_per_rep_m,
        recovery_duration_sec, target_pace_min_sec_per_km,
        target_pace_max_sec_per_km, instruction
      from public.prescription_components
      where prescription_id = source_prescription.id
      order by sequence_order, id;
    end loop;
  end loop;

  return new_program_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.get_authorized_program_claim_states(p_program_ids uuid[])
 RETURNS TABLE(program_id uuid, prescription_id uuid, claim_status text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  current_user_id uuid := auth.uid();
  is_admin boolean;
  is_coach boolean;
begin
  if current_user_id is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;
  if p_program_ids is null
    or cardinality(p_program_ids) = 0
    or cardinality(p_program_ids) > 20
    or array_position(p_program_ids, null) is not null
  then
    raise exception 'Program selection is invalid' using errcode = '22023';
  end if;

  select
    coalesce(bool_or(roles.name = 'ADMIN'), false),
    coalesce(bool_or(roles.name = 'COACH'), false)
  into is_admin, is_coach
  from public.user_roles
  join public.roles on roles.id = user_roles.role_id
  where user_roles.user_id = current_user_id;

  if not is_admin and not is_coach then
    raise exception 'Program evaluation access is unavailable' using errcode = '42501';
  end if;

  return query
  select program.id, prescription.id, claim.status
  from public.training_programs program
  join public.training_weeks week on week.training_program_id = program.id
  join public.training_prescriptions prescription on prescription.training_week_id = week.id
  left join public.training_claims claim on claim.prescription_id = prescription.id
  where program.id = any(p_program_ids)
    and week.planning_status = 'PUBLISHED'
    and (is_admin or (is_coach and program.created_by = current_user_id and public.coaches_race_goal(program.race_goal_id)));
end;
$function$;

CREATE OR REPLACE FUNCTION public.notify_claim_validation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  claim_record record;
begin
  -- The M6 evaluator updates its provisional validation before returning from
  -- Claim submission. Only the final NEEDS_REVIEW result requires Coach action.
  if new.evaluation_source = 'AUTOMATIC' and new.result = 'NEEDS_REVIEW'
    and old.evaluation_source = 'AUTOMATIC'
  then
    select claim.id as claim_id, prescription.title as prescription_title,
      program.created_by as coach_id, claim.athlete_id, profile.full_name as athlete_name
    into claim_record
    from public.training_claims claim
    join public.training_prescriptions prescription on prescription.id = claim.prescription_id
    join public.training_weeks week on week.id = prescription.training_week_id
    join public.training_programs program on program.id = week.training_program_id
    join public.profiles profile on profile.id = claim.athlete_id
    where claim.id = new.claim_id and claim.status = 'SUBMITTED';

    if claim_record.coach_id is not null and (claim_record.coach_id = claim_record.athlete_id or exists (
      select 1 from public.coach_athletes link
      where link.coach_id = claim_record.coach_id and link.athlete_id = claim_record.athlete_id
      union all
      select 1 from public.user_roles admin_role
      join public.roles admin_name on admin_name.id = admin_role.role_id
      where admin_role.user_id = claim_record.coach_id and admin_name.name = 'ADMIN'
    )) and exists (
      select 1 from public.user_roles user_role
      join public.roles role on role.id = user_role.role_id
      where user_role.user_id = claim_record.coach_id and role.name = 'COACH'
    ) then
      insert into public.notifications (
        recipient_user_id, type, event_key, title, body, target_path
      ) values (
        claim_record.coach_id, 'CLAIM_SUBMITTED', 'claim-submitted:' || new.claim_id,
        'Training submitted for review',
        left(coalesce(nullif(trim(claim_record.athlete_name), ''), 'An athlete') ||
          ' submitted ' || claim_record.prescription_title || ' for your review.', 1000),
        '/dashboard/validation/' || new.claim_id
      ) on conflict (event_key) do nothing;
    end if;
  end if;

  if old.evaluation_source = 'AUTOMATIC' and new.evaluation_source = 'COACH'
    and new.result in ('VERIFIED', 'PARTIAL', 'REJECTED')
  then
    select claim.athlete_id, prescription.title as prescription_title
    into claim_record
    from public.training_claims claim
    join public.training_prescriptions prescription on prescription.id = claim.prescription_id
    where claim.id = new.claim_id and claim.status = 'SUBMITTED';

    if claim_record.athlete_id is not null then
      insert into public.notifications (
        recipient_user_id, type, event_key, title, body, target_path
      ) values (
        claim_record.athlete_id, 'CLAIM_REVIEWED', 'claim-reviewed:' || new.claim_id,
        'Training reviewed',
        left('Your ' || claim_record.prescription_title || ' training session has been reviewed.', 1000),
        '/dashboard/claims/' || new.claim_id
      ) on conflict (event_key) do nothing;
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.notify_program_cancellation_request()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  program_record public.training_programs;
begin
  select * into program_record from public.training_programs where id = new.training_program_id;
  if program_record.id is not null and (program_record.created_by = new.requested_by or exists (
      select 1 from public.coach_athletes link
      where link.coach_id = program_record.created_by and link.athlete_id = new.requested_by
      union all
      select 1 from public.user_roles admin_role
      join public.roles admin_name on admin_name.id = admin_role.role_id
      where admin_role.user_id = program_record.created_by and admin_name.name = 'ADMIN'
    )) and exists (
    select 1 from public.user_roles user_role
    join public.roles role on role.id = user_role.role_id
    where user_role.user_id = program_record.created_by and role.name = 'COACH'
  ) then
    insert into public.notifications (
      recipient_user_id, type, event_key, title, body, target_path
    ) values (
      program_record.created_by, 'PROGRAM_CANCELLATION_REQUESTED',
      'cancellation-requested:' || new.id,
      'Cancellation requested',
      left('An athlete requested to end ' || program_record.name || '.', 1000),
      '/dashboard/training/' || program_record.id
    ) on conflict (event_key) do nothing;
  end if;
  return new;
end;
$function$;

-- Athletes are not left stuck with a plan from a Coach they removed.

CREATE OR REPLACE FUNCTION public.cancel_own_preset_program(p_program_id uuid, p_reason text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    and (program.evaluation_mode = 'AUTOMATIC' or public.own_program_is_uncoached(program.id))
    and goal.athlete_id = auth.uid()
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
$function$;

CREATE OR REPLACE FUNCTION public.complete_own_preset_race_goal(p_race_goal_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
        and program.evaluation_mode = 'COACH'
        and (program.status = 'PUBLISHED'
          or (program.status = 'DRAFT' and not public.own_program_is_uncoached(program.id)))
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
$function$;

CREATE OR REPLACE FUNCTION public.select_training_preset(p_preset_code text, p_race_goal_id uuid, p_duration_weeks integer, p_run_days integer[], p_long_run_day integer, p_weekly_distance_m integer, p_recent_long_run_m integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_preset public.training_presets;
  v_row public.training_preset_weeks;
  v_first public.training_preset_weeks;
  v_race_date date;
  v_race_name text;
  v_race_distance integer;
  v_days integer[];
  v_chosen integer[];
  v_quality_day integer;
  v_sessions integer;
  v_next integer;
  v_factor numeric;
  v_program_id uuid;
  v_week_id uuid;
  v_start date;
  v_week_start date;
  v_week integer;
  v_day integer;
  v_date date;
  v_long_m integer;
  v_quality_m integer;
  v_easy_m integer;
  v_menu text;
  v_type text;
  v_title text;
  v_note text;
  v_distance_m integer;
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access required' using errcode = '42501';
  end if;

  select * into v_preset from public.training_presets where code = p_preset_code;
  select coalesce(array_agg(distinct day order by day), '{}') into v_days
  from unnest(p_run_days) day where day between 1 and 7;

  if v_preset.code is null or p_race_goal_id is null or p_duration_weeks is null
    or p_long_run_day is null or p_weekly_distance_m is null or p_recent_long_run_m is null
    or p_duration_weeks not between v_preset.min_weeks and v_preset.max_weeks
    or cardinality(v_days) < 3
    or cardinality(v_days) <> cardinality(p_run_days)
    or p_long_run_day not in (6, 7)
    or not (p_long_run_day = any(v_days))
    or p_weekly_distance_m not between v_preset.min_weekly_m and 200000
    or p_recent_long_run_m not between v_preset.min_long_run_m and 42000
    or p_recent_long_run_m > p_weekly_distance_m
  then
    raise exception 'Invalid preset preferences' using errcode = '22023';
  end if;

  select race.event_date, race.name, race.distance_m
    into v_race_date, v_race_name, v_race_distance
  from public.athlete_race_goals goal
  join public.races race on race.id = goal.race_id
  where goal.id = p_race_goal_id
    and goal.athlete_id = auth.uid() and goal.status = 'ACTIVE'
  for update of goal;
  if v_race_date is null
    or v_race_distance not between v_preset.min_distance_m and v_preset.max_distance_m
  then
    raise exception 'Race goal is not eligible for this preset' using errcode = '22023';
  end if;

  v_start := v_race_date - (extract(isodow from v_race_date)::integer - 1)
    - (p_duration_weeks - 1) * 7;
  if v_start < current_date or exists (
    select 1 from public.training_programs program
    where program.race_goal_id = p_race_goal_id
      and (program.status = 'PUBLISHED'
        or (program.status = 'DRAFT' and not public.own_program_is_uncoached(program.id)))
  ) then
    raise exception 'The selected plan length is no longer available for this goal'
      using errcode = '22023';
  end if;

  -- Low weekly volume limits how many runs the week is split into.
  v_sessions := least(cardinality(v_days), case
    when p_weekly_distance_m >= v_preset.five_day_min_weekly_m then 5
    when p_weekly_distance_m >= v_preset.four_day_min_weekly_m then 4
    else 3
  end);

  -- Spread the other runs around the long run, avoiding the day after it.
  v_chosen := array[p_long_run_day];
  while cardinality(v_chosen) < v_sessions loop
    select day into v_next
    from unnest(v_days) day
    where not (day = any(v_chosen))
    order by
      case when day = p_long_run_day % 7 + 1 then 1 else 0 end,
      (select min(least((day - used + 7) % 7, (used - day + 7) % 7))
        from unnest(v_chosen) used) desc,
      (day - p_long_run_day + 7) % 7
    limit 1;
    v_chosen := v_chosen || v_next;
  end loop;

  -- The quality run sits furthest from the long run.
  select day into v_quality_day
  from unnest(v_chosen) day
  where day <> p_long_run_day
  order by least((day - p_long_run_day + 7) % 7, (p_long_run_day - day + 7) % 7) desc,
    (day - p_long_run_day + 7) % 7
  limit 1;

  v_factor := least(1.25, greatest(0.75,
    p_weekly_distance_m::numeric / v_preset.reference_weekly_m));

  select * into strict v_first from public.training_preset_weeks
  where preset_code = v_preset.code and weeks_to_race = v_preset.max_weeks - 1;

  insert into public.training_programs
    (race_goal_id, name, description, start_date, end_date, created_by, status, evaluation_mode)
  values (
    p_race_goal_id, left(v_preset.name || ' preset · ' || v_race_name, 160),
    p_duration_weeks || '-week ' || v_preset.name || ' preset. Self-serve plan, scored automatically.',
    v_start, v_race_date, auth.uid(), 'DRAFT', 'AUTOMATIC'
  ) returning id into v_program_id;

  for v_week in 1..p_duration_weeks loop
    select * into strict v_row from public.training_preset_weeks
    where preset_code = v_preset.code and weeks_to_race = p_duration_weeks - v_week;
    v_week_start := v_start + (v_week - 1) * 7;

    insert into public.training_weeks
      (training_program_id, week_number, phase, start_date, end_date, planning_status)
    values (v_program_id, v_week, v_row.phase, v_week_start,
      least(v_week_start + 6, v_race_date), 'DRAFT')
    returning id into v_week_id;

    -- The long run starts from the Athlete's own recent run and grows by at
    -- most 1 km per plan week, whichever plan length was chosen.
    v_long_m := least(v_preset.long_run_max_m,
      least(v_preset.long_run_start_cap_m, p_recent_long_run_m)
      + least(v_row.long_run_increment_m, (v_week - 1) * 1000));
    -- Shorter plans start deeper in the table, so the other runs ramp up from
    -- the first template row instead of jumping to that week's distance.
    v_easy_m := greatest(2000, (round(least(v_row.easy_distance_m,
      v_first.easy_distance_m + (v_week - 1) * 500) * v_factor / 500) * 500)::integer);
    v_quality_m := greatest(2500, (round(least(v_row.quality_distance_m,
      v_first.quality_distance_m + (v_week - 1) * 500) * v_factor / 500) * 500)::integer);

    for v_day in 1..7 loop
      v_date := v_week_start + (v_day - 1);
      v_menu := null;

      if v_week = p_duration_weeks then
        if v_date = v_race_date then
          v_menu := 'LONG';
          v_type := 'LONG';
          v_title := v_preset.name || ' race day';
          v_note := 'Race day. Start controlled and adjust effort to the conditions.';
          v_distance_m := v_race_distance;
        elsif v_day = any(v_days) and v_date < v_race_date and (
          select count(*) from unnest(v_days) later
          where later > v_day and v_week_start + (later - 1) < v_race_date
        ) < 2 then
          v_menu := 'EASY';
          v_type := 'EASY';
          v_title := 'Race week easy run';
          v_note := 'Keep this run short and easy.';
          v_distance_m := v_easy_m;
        end if;
      elsif v_day = p_long_run_day then
        v_menu := 'LONG';
        v_type := 'LONG';
        v_title := 'Long run';
        v_note := 'Relaxed conversational effort. Walking breaks are fine.';
        v_distance_m := v_long_m;
      elsif v_day = v_quality_day then
        v_type := case v_row.quality_type when 'STEADY' then 'MEDIUM' else v_row.quality_type end;
        v_menu := case v_row.quality_type
          when 'EASY' then 'EASY' when 'STEADY' then 'MEDIUM' else 'SPEED' end;
        v_title := case v_row.quality_type
          when 'EASY' then 'Easy run with strides' when 'STEADY' then 'Steady run'
          when 'TEMPO' then 'Tempo run' else 'Interval session' end;
        v_note := case v_row.quality_type
          when 'EASY' then 'Easy effort, then 4–6 relaxed 20-second strides.'
          when 'STEADY' then 'Start and finish easy. Run the middle at a steady effort where you can still speak in short sentences.'
          when 'TEMPO' then 'Warm up 1 km, run comfortably hard (about 7 out of 10), cool down 1 km. The total includes warm-up and cool-down.'
          else 'Warm up 1 km, repeat 400–800 m hard but controlled with easy jogging between, cool down 1 km. The total includes recoveries.'
        end;
        v_distance_m := v_quality_m;
      elsif v_day = any(v_chosen) then
        v_menu := 'EASY';
        v_type := 'EASY';
        v_title := 'Easy run';
        v_note := 'Conversational effort.';
        v_distance_m := v_easy_m;
      end if;

      if v_menu is not null then
        with prescription as (
          insert into public.training_prescriptions
            (training_week_id, training_menu, scheduled_date, title, description)
          values (v_week_id, v_menu, v_date, v_title, v_note)
          returning id
        )
        insert into public.prescription_components
          (prescription_id, sequence_order, component_type, target_distance_m, instruction)
        select id, 1, v_type, v_distance_m, v_note from prescription;
      end if;
    end loop;
  end loop;

  -- The existing publication trigger publishes every week in this transaction.
  update public.training_programs set status = 'PUBLISHED' where id = v_program_id;
  insert into public.training_preset_selections
    (preset_code, race_goal_id, athlete_id, duration_weeks, running_days, run_days,
      long_run_day, weekly_distance_m, recent_long_run_m, status, program_id)
  values (v_preset.code, p_race_goal_id, auth.uid(), p_duration_weeks, v_sessions, v_days,
    p_long_run_day, p_weekly_distance_m, p_recent_long_run_m, 'SELECTED', v_program_id);
  return v_program_id;
end;
$function$;

commit;
