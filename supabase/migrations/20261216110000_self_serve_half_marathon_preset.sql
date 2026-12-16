begin;

-- Preserve older request rows, but record new Athlete choices without a review step.
alter table public.half_marathon_preset_requests
  drop constraint half_marathon_preset_requests_status_check;
alter table public.half_marathon_preset_requests
  add constraint half_marathon_preset_requests_status_check
    check (status in ('PENDING', 'APPROVED', 'DECLINED', 'SELECTED'));
alter table public.half_marathon_preset_requests
  drop constraint half_marathon_preset_requests_review_check;
alter table public.half_marathon_preset_requests
  add constraint half_marathon_preset_requests_review_check check (
    (status = 'PENDING' and reviewed_by is null and reviewed_at is null and program_id is null)
    or (status = 'APPROVED' and reviewed_by is not null and reviewed_at is not null and program_id is not null)
    or (status = 'DECLINED' and reviewed_by is not null and reviewed_at is not null and program_id is null)
    or (status = 'SELECTED' and reviewed_by is null and reviewed_at is null and program_id is not null)
  );

-- The former request and review entry points must not remain callable by clients.
revoke execute on function public.request_half_marathon_preset(uuid, integer, integer, integer, integer, integer)
  from public, anon, authenticated;
revoke execute on function public.review_half_marathon_preset_request(uuid, boolean)
  from public, anon, authenticated;

create function public.select_half_marathon_preset(
  p_race_goal_id uuid,
  p_duration_weeks integer,
  p_running_days integer,
  p_long_run_day integer,
  p_weekly_distance_m integer,
  p_recent_long_run_m integer
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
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

  select race.event_date, race.name, race.distance_m
    into v_race_date, v_race_name, v_race_distance
  from public.athlete_race_goals goal
  join public.races race on race.id = goal.race_id
  where goal.id = p_race_goal_id
    and goal.athlete_id = auth.uid() and goal.status = 'ACTIVE'
  for update of goal, race;
  if v_race_date is null or v_race_distance not between 20900 and 21200 then
    raise exception 'Race goal is no longer eligible' using errcode = '22023';
  end if;
  v_start := v_race_date - (extract(isodow from v_race_date)::integer - 1)
    - (p_duration_weeks - 1) * 7;
  if v_start < current_date or exists (
    select 1 from public.training_programs program
    where program.race_goal_id = p_race_goal_id
      and program.status in ('DRAFT', 'PUBLISHED')
  ) then
    raise exception 'The selected plan length is no longer available for this goal' using errcode = '22023';
  end if;

  insert into public.training_programs
    (race_goal_id, name, description, start_date, end_date, created_by, status)
  values (
    p_race_goal_id, '21K preset · ' || v_race_name,
    p_duration_weeks || '-week 21K preset. Athlete-selected starter plan.',
    v_start, v_race_date, auth.uid(), 'DRAFT'
  ) returning id into v_program_id;

  for v_week in 1..p_duration_weeks loop
    v_schedule_week := v_week - (p_duration_weeks - 12);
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

    if v_week = p_duration_weeks then
      -- Race day is always anchored to the actual event, irrespective of weekday.
      insert into public.training_prescriptions
        (training_week_id, training_menu, scheduled_date, title, description)
      values (v_week_id, 'LONG', v_race_date, 'Half marathon race',
        'Race day. Follow your event plan and adjust effort to conditions.')
      returning id into v_prescription_id;
      insert into public.prescription_components
        (prescription_id, sequence_order, component_type, target_distance_m, instruction)
      values (v_prescription_id, 1, 'LONG', v_race_distance,
        'Complete the race at a sustainable effort.');
      for v_slot in 1..2 loop
        v_day := v_race_date - case when v_slot = 1 then 3 else 1 end;
        if v_day >= v_week_start then
          insert into public.training_prescriptions
            (training_week_id, training_menu, scheduled_date, title, description)
          values (v_week_id, 'EASY', v_day, 'Race week easy run', 'Keep this run easy.')
          returning id into v_prescription_id;
          insert into public.prescription_components
            (prescription_id, sequence_order, component_type, target_distance_m)
          values (v_prescription_id, 1, 'EASY', case when v_slot = 1 then 4000 else 3000 end);
        end if;
      end loop;
    else
      v_long_m := least(20000,
        least(12000, p_recent_long_run_m)
        + case when v_schedule_week < 1 then 0
          else (array[0,1000,2000,3000,4000,5000,2000,6000,7000,8000,4000])[v_schedule_week]
        end);
      for v_slot in 1..p_running_days loop
        v_offset := case
          when p_running_days = 3 then
            case v_slot when 1 then -4 when 2 then -2 else 0 end
          when p_running_days = 4 then
            case v_slot when 1 then -5 when 2 then -3 when 3 then 0 else -1 end
          else
            case v_slot when 1 then -5 when 2 then -4 when 3 then 0
              when 4 then -3 else -1 end
        end;
        v_day := v_week_start + ((p_long_run_day - 1 + v_offset + 70) % 7);
        v_menu := case when v_slot = 3 then 'LONG' when v_slot = 2 then 'MEDIUM' else 'EASY' end;
        v_target_m := case when v_slot = 3 then v_long_m
          when v_slot = 2 then 6000
          when p_running_days = 5 then 3000 else 4000 end;
        insert into public.training_prescriptions
          (training_week_id, training_menu, scheduled_date, title, description)
        values (v_week_id, v_menu, v_day,
          case v_menu when 'LONG' then 'Long run' when 'MEDIUM' then 'Steady run'
            else 'Easy run' end,
          'Suggested starter distance; adjust training if needed.')
        returning id into v_prescription_id;
        insert into public.prescription_components
          (prescription_id, sequence_order, component_type, target_distance_m)
        values (v_prescription_id, 1, v_menu, v_target_m);
      end loop;
    end if;
  end loop;

  -- The existing publication trigger publishes each generated week in this transaction.
  update public.training_programs set status = 'PUBLISHED' where id = v_program_id;
  insert into public.half_marathon_preset_requests
    (race_goal_id, athlete_id, duration_weeks, running_days, long_run_day,
      weekly_distance_m, recent_long_run_m, status, program_id)
  values (p_race_goal_id, auth.uid(), p_duration_weeks, p_running_days, p_long_run_day,
    p_weekly_distance_m, p_recent_long_run_m, 'SELECTED', v_program_id);
  return v_program_id;
end;
$$;

revoke execute on function public.select_half_marathon_preset(uuid, integer, integer, integer, integer, integer)
  from public, anon, authenticated;
grant execute on function public.select_half_marathon_preset(uuid, integer, integer, integer, integer, integer)
  to authenticated;

drop function public.review_half_marathon_preset_request(uuid, boolean);
drop function public.request_half_marathon_preset(uuid, integer, integer, integer, integer, integer);

commit;
