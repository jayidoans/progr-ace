begin;

-- Preset plans are data. One generator builds every distance from these rows.
create table public.training_presets (
  code text primary key,
  name text not null,
  race_distance_m integer not null,
  min_distance_m integer not null,
  max_distance_m integer not null,
  min_weeks integer not null,
  max_weeks integer not null,
  min_weekly_m integer not null,
  min_long_run_m integer not null,
  four_day_min_weekly_m integer not null,
  five_day_min_weekly_m integer not null,
  reference_weekly_m integer not null,
  long_run_start_cap_m integer not null,
  long_run_max_m integer not null,
  sort_order integer not null
);

create table public.training_preset_weeks (
  preset_code text not null references public.training_presets(code) on delete cascade,
  weeks_to_race integer not null check (weeks_to_race >= 0),
  phase text not null,
  long_run_increment_m integer not null,
  quality_type text not null check (quality_type in ('EASY', 'STEADY', 'TEMPO', 'INTERVAL')),
  quality_distance_m integer not null,
  easy_distance_m integer not null,
  primary key (preset_code, weeks_to_race)
);

alter table public.training_presets enable row level security;
alter table public.training_presets force row level security;
alter table public.training_preset_weeks enable row level security;
alter table public.training_preset_weeks force row level security;
revoke all on public.training_presets from public, anon, authenticated;
revoke all on public.training_preset_weeks from public, anon, authenticated;
grant select on public.training_presets to authenticated;
grant select on public.training_preset_weeks to authenticated;
create policy "training_presets_select" on public.training_presets
  for select to authenticated using (true);
create policy "training_preset_weeks_select" on public.training_preset_weeks
  for select to authenticated using (true);

insert into public.training_presets values
  ('5K',  '5K',  5000,   4900,  5100,  8, 12, 10000, 3000, 14000, 20000, 15000,  6000, 10000, 1),
  ('10K', '10K', 10000,  9900, 10100,  8, 14, 15000, 5000, 18000, 24000, 22000,  9000, 16000, 2),
  ('21K', '21K', 21097, 20900, 21200, 12, 16, 20000, 8000, 20000, 25000, 28000, 12000, 20000, 3);

insert into public.training_preset_weeks
  (preset_code, weeks_to_race, phase, long_run_increment_m, quality_type, quality_distance_m, easy_distance_m)
values
  ('5K', 11, 'Base',         0, 'EASY',     3000, 3000),
  ('5K', 10, 'Base',       500, 'EASY',     3000, 3000),
  ('5K',  9, 'Base',      1000, 'EASY',     3500, 3000),
  ('5K',  8, 'Base',       500, 'STEADY',   3000, 3000),
  ('5K',  7, 'Build',     1500, 'STEADY',   4000, 3500),
  ('5K',  6, 'Build',     2000, 'INTERVAL', 4000, 3500),
  ('5K',  5, 'Build',     2500, 'TEMPO',    4500, 4000),
  ('5K',  4, 'Build',     1500, 'INTERVAL', 4000, 3500),
  ('5K',  3, 'Build',     3000, 'TEMPO',    5000, 4000),
  ('5K',  2, 'Peak',      4000, 'INTERVAL', 5000, 4000),
  ('5K',  1, 'Taper',     1500, 'INTERVAL', 4000, 3000),
  ('5K',  0, 'Race week',    0, 'EASY',     2500, 2500),

  ('10K', 13, 'Base',         0, 'EASY',     4000, 4000),
  ('10K', 12, 'Base',      1000, 'EASY',     4500, 4000),
  ('10K', 11, 'Base',      2000, 'STEADY',   5000, 4000),
  ('10K', 10, 'Base',      1000, 'EASY',     4000, 3500),
  ('10K',  9, 'Build',     2000, 'STEADY',   5500, 4500),
  ('10K',  8, 'Build',     3000, 'TEMPO',    6000, 4500),
  ('10K',  7, 'Build',     4000, 'INTERVAL', 6000, 5000),
  ('10K',  6, 'Build',     2000, 'STEADY',   5000, 4000),
  ('10K',  5, 'Build',     4000, 'TEMPO',    7000, 5000),
  ('10K',  4, 'Build',     5000, 'INTERVAL', 7000, 5000),
  ('10K',  3, 'Peak',      6000, 'TEMPO',    7500, 5000),
  ('10K',  2, 'Peak',      6000, 'INTERVAL', 7000, 5000),
  ('10K',  1, 'Taper',     2000, 'TEMPO',    5000, 4000),
  ('10K',  0, 'Race week',    0, 'EASY',     3500, 3500),

  ('21K', 15, 'Base',         0, 'EASY',     5000, 5000),
  ('21K', 14, 'Base',       500, 'EASY',     5000, 5000),
  ('21K', 13, 'Base',      1000, 'EASY',     5500, 5000),
  ('21K', 12, 'Base',         0, 'EASY',     5000, 4500),
  ('21K', 11, 'Base',         0, 'EASY',     6000, 5000),
  ('21K', 10, 'Base',      1000, 'STEADY',   6000, 5000),
  ('21K',  9, 'Base',      2000, 'STEADY',   6500, 5500),
  ('21K',  8, 'Base',      3000, 'TEMPO',    7000, 5500),
  ('21K',  7, 'Build',     4000, 'TEMPO',    7000, 6000),
  ('21K',  6, 'Build',     5000, 'INTERVAL', 8000, 6000),
  ('21K',  5, 'Build',     2000, 'STEADY',   6000, 5000),
  ('21K',  4, 'Build',     6000, 'TEMPO',    8000, 6000),
  ('21K',  3, 'Build',     7000, 'INTERVAL', 8000, 6000),
  ('21K',  2, 'Peak',      8000, 'TEMPO',    9000, 6000),
  ('21K',  1, 'Taper',     4000, 'STEADY',   6000, 4500),
  ('21K',  0, 'Race week',    0, 'EASY',     4000, 4000);

-- One selection history for every distance.
alter table public.half_marathon_preset_requests rename to training_preset_selections;
alter table public.training_preset_selections
  drop constraint half_marathon_preset_requests_duration_weeks_check,
  drop constraint half_marathon_preset_requests_weekly_distance_m_check,
  drop constraint half_marathon_preset_requests_recent_long_run_m_check,
  drop constraint half_marathon_preset_requests_baseline_check,
  add column preset_code text not null default '21K' references public.training_presets(code),
  add column run_days integer[],
  add constraint training_preset_selections_duration_check check (duration_weeks between 8 and 16),
  add constraint training_preset_selections_baseline_check check (
    weekly_distance_m between 1000 and 200000
    and recent_long_run_m between 1000 and 42000
    and recent_long_run_m <= weekly_distance_m
  );
alter table public.training_preset_selections alter column preset_code drop default;

drop policy "half_marathon_requests_select" on public.training_preset_selections;
create policy "training_preset_selections_select" on public.training_preset_selections
for select to authenticated using (
  athlete_id = (select auth.uid()) or public.has_role('ADMIN')
);

drop function public.select_half_marathon_preset(uuid, integer, integer, integer, integer, integer);

create function public.select_training_preset(
  p_preset_code text,
  p_race_goal_id uuid,
  p_duration_weeks integer,
  p_run_days integer[],
  p_long_run_day integer,
  p_weekly_distance_m integer,
  p_recent_long_run_m integer
) returns uuid language plpgsql security definer set search_path = '' as $$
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
    where program.race_goal_id = p_race_goal_id and program.status in ('DRAFT', 'PUBLISHED')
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
$$;

revoke execute on function public.select_training_preset(text, uuid, integer, integer[], integer, integer, integer)
  from public, anon;
grant execute on function public.select_training_preset(text, uuid, integer, integer[], integer, integer, integer)
  to authenticated;

commit;
