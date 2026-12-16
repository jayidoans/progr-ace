begin;

-- Progressive planning already supports a partial final week at the race date.

create table public.half_marathon_preset_requests (
  id uuid primary key default gen_random_uuid(),
  race_goal_id uuid not null references public.athlete_race_goals(id) on delete restrict,
  athlete_id uuid not null references public.profiles(id) on delete restrict,
  duration_weeks integer not null check (duration_weeks in (12, 14, 16)),
  running_days integer not null check (running_days between 3 and 5),
  long_run_day integer not null check (long_run_day between 1 and 7),
  weekly_distance_m integer not null check (weekly_distance_m between 20000 and 200000),
  recent_long_run_m integer not null check (recent_long_run_m between 8000 and 42000),
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'DECLINED')),
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  program_id uuid unique references public.training_programs(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint half_marathon_preset_requests_review_check check (
    (status = 'PENDING' and reviewed_by is null and reviewed_at is null and program_id is null)
    or (status = 'APPROVED' and reviewed_by is not null and reviewed_at is not null and program_id is not null)
    or (status = 'DECLINED' and reviewed_by is not null and reviewed_at is not null and program_id is null)
  ),
  constraint half_marathon_preset_requests_baseline_check check (
    recent_long_run_m <= weekly_distance_m and (running_days < 5 or weekly_distance_m >= 25000)
  )
);

create unique index half_marathon_preset_requests_one_pending_idx
  on public.half_marathon_preset_requests(race_goal_id) where status = 'PENDING';
create index half_marathon_preset_requests_status_idx
  on public.half_marathon_preset_requests(status, created_at desc);

alter table public.half_marathon_preset_requests enable row level security;
alter table public.half_marathon_preset_requests force row level security;
revoke all on public.half_marathon_preset_requests from public, anon, authenticated;
grant select on public.half_marathon_preset_requests to authenticated;

create policy "half_marathon_requests_select" on public.half_marathon_preset_requests
for select to authenticated using (
  athlete_id = (select auth.uid()) or public.has_role('COACH') or public.has_role('ADMIN')
);

create function public.request_half_marathon_preset(
  p_race_goal_id uuid,
  p_duration_weeks integer,
  p_running_days integer,
  p_long_run_day integer,
  p_weekly_distance_m integer,
  p_recent_long_run_m integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_race_date date;
  v_race_distance integer;
  v_request_id uuid;
begin
  if auth.uid() is null or not public.has_role('ATHLETE') then
    raise exception 'Athlete access required' using errcode = '42501';
  end if;
  if p_race_goal_id is null or p_duration_weeks is null or p_running_days is null
    or p_long_run_day is null or p_weekly_distance_m is null or p_recent_long_run_m is null
    or p_duration_weeks not in (12, 14, 16)
    or p_running_days not between 3 and 5
    or p_long_run_day not between 1 and 7
    or p_weekly_distance_m not between 20000 and 200000
    or p_recent_long_run_m not between 8000 and 42000
    or p_recent_long_run_m > p_weekly_distance_m
    or (p_running_days = 5 and p_weekly_distance_m < 25000)
  then
    raise exception 'Invalid 21K preset preferences' using errcode = '22023';
  end if;

  select race.event_date, race.distance_m into v_race_date, v_race_distance
  from public.athlete_race_goals goal
  join public.races race on race.id = goal.race_id
  where goal.id = p_race_goal_id and goal.athlete_id = auth.uid() and goal.status = 'ACTIVE'
  for update of goal, race;
  if v_race_date is null or v_race_distance not between 20900 and 21200
    or (v_race_date - (extract(isodow from v_race_date)::integer - 1)
      - (p_duration_weeks - 1) * 7) < current_date
  then
    raise exception 'Race goal is not eligible for this 21K preset' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.training_programs program
    where program.race_goal_id = p_race_goal_id and program.status in ('DRAFT', 'PUBLISHED')
  ) then
    raise exception 'Race goal already has a training program' using errcode = '22023';
  end if;

  insert into public.half_marathon_preset_requests
    (race_goal_id, athlete_id, duration_weeks, running_days, long_run_day,
      weekly_distance_m, recent_long_run_m)
  values (p_race_goal_id, auth.uid(), p_duration_weeks, p_running_days, p_long_run_day,
    p_weekly_distance_m, p_recent_long_run_m)
  returning id into v_request_id;
  return v_request_id;
end;
$$;

revoke execute on function public.request_half_marathon_preset(uuid, integer, integer, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.request_half_marathon_preset(uuid, integer, integer, integer, integer, integer)
  to authenticated;

create function public.review_half_marathon_preset_request(p_request_id uuid, p_approve boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_request public.half_marathon_preset_requests;
  v_race_date date;
  v_race_name text;
  v_race_distance integer;
  v_program_id uuid;
  v_week_id uuid;
  v_prescription_id uuid;
  v_start date;
  v_week_start date;
  v_week_end date;
  v_day date;
  v_long_m integer;
  v_offset integer;
  v_menu text;
  v_target_m integer;
  v_week integer;
  v_schedule_week integer;
  v_slot integer;
begin
  if auth.uid() is null or (not public.has_role('COACH') and not public.has_role('ADMIN')) then
    raise exception 'Coach access required' using errcode = '42501';
  end if;
  if p_request_id is null or p_approve is null then
    raise exception 'Invalid review' using errcode = '22023';
  end if;

  select * into v_request from public.half_marathon_preset_requests
  where id = p_request_id for update;
  if not found or v_request.status <> 'PENDING' then
    raise exception 'Pending request not found' using errcode = '22023';
  end if;

  if not p_approve then
    update public.half_marathon_preset_requests
      set status = 'DECLINED', reviewed_by = auth.uid(), reviewed_at = now()
      where id = p_request_id;
    return null;
  end if;

  select race.event_date, race.name, race.distance_m
    into v_race_date, v_race_name, v_race_distance
  from public.athlete_race_goals goal
  join public.races race on race.id = goal.race_id
  where goal.id = v_request.race_goal_id
    and goal.athlete_id = v_request.athlete_id and goal.status = 'ACTIVE'
  for update of goal, race;
  if v_race_date is null or v_race_distance not between 20900 and 21200 then
    raise exception 'Race goal is no longer eligible' using errcode = '22023';
  end if;
  v_start := v_race_date - (extract(isodow from v_race_date)::integer - 1)
    - (v_request.duration_weeks - 1) * 7;
  if v_start < current_date or exists (
    select 1 from public.training_programs program
    where program.race_goal_id = v_request.race_goal_id
      and program.status in ('DRAFT', 'PUBLISHED')
  ) then
    raise exception 'The selected plan length is no longer available for this goal' using errcode = '22023';
  end if;

  insert into public.training_programs
    (race_goal_id, name, description, start_date, end_date, created_by, status)
  values (
    v_request.race_goal_id, '21K preset · ' || v_race_name,
    v_request.duration_weeks || '-week 21K preset. Coach must review every target before publication.',
    v_start, v_race_date, auth.uid(), 'DRAFT'
  ) returning id into v_program_id;

  for v_week in 1..v_request.duration_weeks loop
    v_schedule_week := v_week - (v_request.duration_weeks - 12);
    v_week_start := v_start + (v_week - 1) * 7;
    v_week_end := least(v_week_start + 6, v_race_date);
    insert into public.training_weeks
      (training_program_id, week_number, phase, start_date, end_date, planning_status)
    values (
      v_program_id, v_week,
      case when v_schedule_week <= 4 then 'Base' when v_schedule_week <= 9 then 'Build'
        when v_schedule_week = 10 then 'Peak' when v_schedule_week = 11 then 'Taper'
        else 'Race week' end,
      v_week_start, v_week_end, 'DRAFT'
    ) returning id into v_week_id;

    if v_week = v_request.duration_weeks then
      -- Race day is always anchored to the actual event, irrespective of weekday.
      insert into public.training_prescriptions
        (training_week_id, training_menu, scheduled_date, title, description)
      values (v_week_id, 'LONG', v_race_date, 'Half marathon race',
        'Race day. Coach to review pacing and taper before publication.')
      returning id into v_prescription_id;
      insert into public.prescription_components
        (prescription_id, sequence_order, component_type, target_distance_m, instruction)
      values (v_prescription_id, 1, 'LONG', v_race_distance,
        'Complete the race at an effort agreed with your coach.');
      for v_slot in 1..2 loop
        v_day := v_race_date - case when v_slot = 1 then 3 else 1 end;
        if v_day >= v_week_start then
          insert into public.training_prescriptions
            (training_week_id, training_menu, scheduled_date, title, description)
          values (v_week_id, 'EASY', v_day, 'Race week easy run', 'Keep this easy; coach may adjust.')
          returning id into v_prescription_id;
          insert into public.prescription_components
            (prescription_id, sequence_order, component_type, target_distance_m)
          values (v_prescription_id, 1, 'EASY', case when v_slot = 1 then 4000 else 3000 end);
        end if;
      end loop;
    else
      v_long_m := least(20000,
        least(12000, v_request.recent_long_run_m)
        + case when v_schedule_week < 1 then 0
          else (array[0,1000,2000,3000,4000,5000,2000,6000,7000,8000,4000])[v_schedule_week]
        end);
      for v_slot in 1..v_request.running_days loop
        v_offset := case
          when v_request.running_days = 3 then
            case v_slot when 1 then -4 when 2 then -2 else 0 end
          when v_request.running_days = 4 then
            case v_slot when 1 then -5 when 2 then -3 when 3 then 0 else -1 end
          else
            case v_slot when 1 then -5 when 2 then -4 when 3 then 0
              when 4 then -3 else -1 end
        end;
        v_day := v_week_start + ((v_request.long_run_day - 1 + v_offset + 70) % 7);
        v_menu := case when v_slot = 3 then 'LONG' when v_slot = 2 then 'MEDIUM' else 'EASY' end;
        v_target_m := case when v_slot = 3 then v_long_m
          when v_slot = 2 then 6000
          when v_request.running_days = 5 then 3000 else 4000 end;
        insert into public.training_prescriptions
          (training_week_id, training_menu, scheduled_date, title, description)
        values (v_week_id, v_menu, v_day,
          case v_menu when 'LONG' then 'Long run' when 'MEDIUM' then 'Steady run'
            else 'Easy run' end,
          'Suggested distance. Coach to review before publication.')
        returning id into v_prescription_id;
        insert into public.prescription_components
          (prescription_id, sequence_order, component_type, target_distance_m)
        values (v_prescription_id, 1, v_menu, v_target_m);
      end loop;
    end if;
  end loop;

  update public.half_marathon_preset_requests
    set status = 'APPROVED', reviewed_by = auth.uid(), reviewed_at = now(), program_id = v_program_id
    where id = p_request_id;
  return v_program_id;
end;
$$;

revoke execute on function public.review_half_marathon_preset_request(uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.review_half_marathon_preset_request(uuid, boolean)
  to authenticated;

commit;
