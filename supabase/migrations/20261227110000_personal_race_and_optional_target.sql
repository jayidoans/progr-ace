begin;

-- Athletes may target a race that is not in the shared catalogue. It is stored
-- as a personal race so every existing race join keeps working.
alter table public.races
  add column is_personal boolean not null default false;

drop index public.races_identity_unique_idx;
create unique index races_identity_unique_idx
on public.races (
  lower(trim(name)), event_date, distance_m, coalesce(lower(trim(location)), '')
)
where not is_personal;

drop policy "races_select_authenticated" on public.races;
create policy "races_select_shared_or_authorized"
on public.races for select to authenticated
using (
  not is_personal
  or created_by = (select auth.uid())
  or public.has_role('COACH')
  or public.has_role('ADMIN')
);

alter table public.athlete_race_goals
  alter column target_finish_time_sec drop not null;

create or replace function public.set_active_race_goal(
  p_race_id uuid,
  p_target_finish_time_sec integer,
  p_notes text default null
)
returns public.athlete_race_goals
language plpgsql security invoker set search_path = '' as $$
declare
  current_goal public.athlete_race_goals;
  new_goal public.athlete_race_goals;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;
  if p_target_finish_time_sec <= 0 then
    raise exception 'Target finish time must be positive' using errcode = '22023';
  end if;
  -- Foreign keys bypass RLS, so confirm the caller can see the race.
  if not exists (select 1 from public.races where id = p_race_id) then
    raise exception 'Race was not found' using errcode = 'P0002';
  end if;

  select * into current_goal
  from public.athlete_race_goals
  where athlete_id = auth.uid() and status = 'ACTIVE'
  for update;

  if current_goal.id is not null and current_goal.race_id = p_race_id then
    update public.athlete_race_goals
    set target_finish_time_sec = p_target_finish_time_sec,
        notes = nullif(trim(p_notes), '')
    where id = current_goal.id
    returning * into new_goal;
    return new_goal;
  end if;

  if current_goal.id is not null then
    update public.athlete_race_goals set status = 'CANCELLED' where id = current_goal.id;
  end if;

  insert into public.athlete_race_goals
    (athlete_id, race_id, target_finish_time_sec, status, notes)
  values (auth.uid(), p_race_id, p_target_finish_time_sec, 'ACTIVE', nullif(trim(p_notes), ''))
  returning * into new_goal;
  return new_goal;
end;
$$;

create function public.create_personal_race_goal(
  p_distance_m integer,
  p_event_date date,
  p_target_finish_time_sec integer default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_race_id uuid;
  v_goal_id uuid;
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access required' using errcode = '42501';
  end if;
  if p_distance_m is null or p_distance_m not in (5000, 10000, 21097)
    or p_event_date is null or p_event_date <= current_date
    or p_event_date > current_date + 730
    or p_target_finish_time_sec <= 0
  then
    raise exception 'Invalid personal race target' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.athlete_race_goals
    where athlete_id = auth.uid() and status = 'ACTIVE'
  ) then
    raise exception 'An active race goal already exists' using errcode = '23505';
  end if;

  insert into public.races (name, event_date, distance_m, created_by, is_personal)
  values (
    case p_distance_m when 5000 then 'My 5K' when 10000 then 'My 10K' else 'My Half Marathon' end,
    p_event_date, p_distance_m, auth.uid(), true
  )
  returning id into v_race_id;

  insert into public.athlete_race_goals
    (athlete_id, race_id, target_finish_time_sec, status)
  values (auth.uid(), v_race_id, p_target_finish_time_sec, 'ACTIVE')
  returning id into v_goal_id;
  return v_goal_id;
end;
$$;

revoke execute on function public.create_personal_race_goal(integer, date, integer) from public, anon;
grant execute on function public.create_personal_race_goal(integer, date, integer) to authenticated;

commit;
