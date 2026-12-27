begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();

create function pg_temp.rejects(p_sql text, p_label text)
returns text language plpgsql as $$
begin
  execute p_sql;
  return extensions.ok(false, p_label);
exception when others then
  return extensions.ok(true, p_label);
end;
$$;
create function pg_temp.act_as(p_user int) returns void language sql as $$
  select set_config('request.jwt.claim.sub',
    'b2100000-0000-4000-8000-' || lpad(p_user::text, 12, '0'), true);
$$;
create function pg_temp.athlete(p_user int) returns uuid language sql as $$
  select ('b2100000-0000-4000-8000-' || lpad(p_user::text, 12, '0'))::uuid;
$$;
create function pg_temp.monday(p_weeks int) returns date language sql as $$
  select date_trunc('week', current_date)::date + p_weeks * 7;
$$;

-- 1 athlete (21K), 2 coach, 3 athlete (5K), 4 athlete (10K)
insert into auth.users (id, email, raw_user_meta_data)
select pg_temp.athlete(n), 'preset' || n || '@example.test', '{"full_name":"Preset User"}'
from generate_series(1, 4) n;
insert into public.user_roles (user_id, role_id)
select pg_temp.athlete(2), id from public.roles where name = 'COACH';

insert into public.races (id, name, event_date, distance_m) values
  ('b2200000-0000-4000-8000-000000000001', 'Template Half', pg_temp.monday(20) + 6, 21097),
  ('b2200000-0000-4000-8000-000000000002', 'Template 10K', pg_temp.monday(20) + 5, 10000);
insert into public.athlete_race_goals (id, athlete_id, race_id, status) values
  ('b2300000-0000-4000-8000-000000000001', pg_temp.athlete(1), 'b2200000-0000-4000-8000-000000000001', 'ACTIVE'),
  ('b2300000-0000-4000-8000-000000000004', pg_temp.athlete(4), 'b2200000-0000-4000-8000-000000000002', 'ACTIVE');

select is((select count(*) from public.training_presets), 3::bigint, 'three presets exist');
select is((select count(*) from public.training_presets preset
  where (select count(*) from public.training_preset_weeks week where week.preset_code = preset.code) <> preset.max_weeks),
  0::bigint, 'every preset has a row for each week of its longest plan');

set local role authenticated;

-- Invalid choices create nothing.
select pg_temp.act_as(1);
select pg_temp.rejects(format($$select public.select_training_preset('21K',
  'b2300000-0000-4000-8000-000000000001', %s, %L::integer[], %s, %s, %s)$$, w, d, l, weekly, recent), label)
from (values
  (11, '{2,4,7}', 7, 25000, 9000, 'too few weeks'),
  (17, '{2,4,7}', 7, 25000, 9000, 'too many weeks'),
  (12, '{4,7}', 7, 25000, 9000, 'fewer than three days'),
  (12, '{2,4,6}', 7, 25000, 9000, 'long run day not selected'),
  (12, '{2,4,5}', 5, 25000, 9000, 'long run on a weekday'),
  (12, '{2,2,4,7}', 7, 25000, 9000, 'duplicate days'),
  (12, '{2,4,7,9}', 7, 25000, 9000, 'day outside the week'),
  (12, '{2,4,7}', 7, 19000, 9000, 'weekly base too low'),
  (12, '{2,4,7}', 7, 25000, 7000, 'long run too short')
) v(w, d, l, weekly, recent, label);
select pg_temp.rejects($$select public.select_training_preset('5K',
  'b2300000-0000-4000-8000-000000000001', 10, '{2,4,7}', 7, 25000, 9000)$$, 'preset distance must match the race');
select pg_temp.act_as(2);
select pg_temp.rejects($$select public.select_training_preset('21K',
  'b2300000-0000-4000-8000-000000000001', 12, '{2,4,7}', 7, 25000, 9000)$$, 'Coach cannot create an Athlete preset');
select pg_temp.act_as(4);
select pg_temp.rejects($$select public.select_training_preset('21K',
  'b2300000-0000-4000-8000-000000000001', 12, '{2,4,7}', 7, 25000, 9000)$$, 'another Athlete goal is refused');
reset role;
select is((select count(*) from public.training_programs where evaluation_mode = 'AUTOMATIC'
  and created_by::text like 'b21%'), 0::bigint, 'rejected choices are atomic');

-- 10K: all seven days, high volume, Saturday race.
set local role authenticated;
select pg_temp.act_as(4);
select ok(public.select_training_preset('10K', 'b2300000-0000-4000-8000-000000000004',
  14, '{1,2,3,4,5,6,7}', 6, 30000, 9000) is not null, 'Athlete creates a 14-week 10K plan');
reset role;
create temporary view ten_k as
  select week.week_number, week.phase, prescription.scheduled_date, prescription.training_menu,
    prescription.title, component.target_distance_m,
    extract(isodow from prescription.scheduled_date)::int as dow
  from public.training_programs program
  join public.training_weeks week on week.training_program_id = program.id
  join public.training_prescriptions prescription on prescription.training_week_id = week.id
  join public.prescription_components component on component.prescription_id = prescription.id
  where program.created_by = pg_temp.athlete(4) and program.status = 'PUBLISHED';
select is((select count(*) from ten_k where week_number <= 13), 65::bigint, 'seven available days still give five runs');
select is((select count(*) from ten_k where week_number <= 13 and training_menu = 'LONG' and dow = 6), 13::bigint,
  'long run stays on Saturday');
select is((select count(*) from ten_k where week_number <= 13 and dow = 7), 0::bigint, 'day after the long run stays free');
select is((select max(week_number) from ten_k), 14, 'plan has the chosen length');
select is((select count(*) from ten_k where title = '10K race day' and scheduled_date = pg_temp.monday(20) + 5),
  1::bigint, 'race is scheduled on race day');
select is((select count(*) from ten_k where week_number = 14 and scheduled_date > pg_temp.monday(20) + 5), 0::bigint,
  'nothing is scheduled after the race');
select is((select target_distance_m from ten_k where week_number = 1 and training_menu = 'LONG'), 9000,
  'first long run equals the recent long run');
select ok((select max(target_distance_m) from ten_k where training_menu = 'LONG' and week_number <= 13) <= 16000,
  'long run respects the preset maximum');

-- 5K: exact chosen days, low volume, personal race.
set local role authenticated;
select pg_temp.act_as(3);
select ok(public.create_personal_race_goal(5000, pg_temp.monday(12) + 6, null) is not null,
  'Athlete creates a personal 5K target without a finish time');
select pg_temp.rejects($$select public.create_personal_race_goal(5000, current_date + 90, null)$$,
  'a second active goal is refused');
select is((select count(*) from public.races where is_personal), 1::bigint, 'owner reads the personal race');
select pg_temp.rejects($$insert into public.races (name, event_date, distance_m, is_personal)
  values ('x', current_date + 9, 5000, true)$$, 'personal flag cannot be written directly');
select pg_temp.act_as(1);
select is((select count(*) from public.races where is_personal), 0::bigint, 'another Athlete cannot read it');
reset role;
create temporary table personal_ids as
  select goal.id as goal_id, goal.race_id from public.athlete_race_goals goal
  where goal.athlete_id = pg_temp.athlete(3);
grant select on personal_ids to authenticated;
set local role authenticated;
select pg_temp.rejects($$select public.set_active_race_goal((select race_id from personal_ids), null)$$,
  'another Athlete cannot target someone else''s personal race');
select pg_temp.act_as(3);
select ok(public.select_training_preset('5K', (select goal_id from personal_ids),
  8, '{2,4,6,7}', 7, 10000, 3000) is not null, 'Athlete creates an 8-week 5K plan');
reset role;
create temporary view five_k as
  select week.week_number, prescription.id, prescription.scheduled_date, prescription.training_menu,
    component.target_distance_m, extract(isodow from prescription.scheduled_date)::int as dow
  from public.training_programs program
  join public.training_weeks week on week.training_program_id = program.id
  join public.training_prescriptions prescription on prescription.training_week_id = week.id
  join public.prescription_components component on component.prescription_id = prescription.id
  where program.created_by = pg_temp.athlete(3) and program.status = 'PUBLISHED';
select is((select count(*) from five_k where week_number <= 7), 21::bigint, 'low volume limits the week to three runs');
select is((select count(*) from five_k where week_number <= 7 and dow not in (2,4,6,7)), 0::bigint,
  'only chosen days are used');
select ok((select sum(target_distance_m) from five_k where week_number = 1) <= 10000,
  'first week does not exceed the current base');
select is((select count(*) from five_k where week_number = 8), 3::bigint, 'race week has two easy runs and the race');

-- 21K: fixed expectation for the common three-day week.
set local role authenticated;
select pg_temp.act_as(1);
select ok(public.select_training_preset('21K', 'b2300000-0000-4000-8000-000000000001',
  16, '{3,5,7}', 7, 28000, 12000) is not null, 'Athlete creates a 16-week 21K plan');
select pg_temp.rejects($$select public.select_training_preset('21K',
  'b2300000-0000-4000-8000-000000000001', 12, '{3,5,7}', 7, 28000, 12000)$$, 'duplicate plan is refused');
select is((select count(*) from public.training_preset_selections), 1::bigint, 'Athlete reads only own selection');
select pg_temp.rejects($$update public.training_programs set evaluation_mode = 'COACH'
  where created_by = auth.uid()$$, 'Athlete cannot change the evaluation mode');
reset role;
select is((select count(*) from public.training_prescriptions prescription
  join public.training_weeks week on week.id = prescription.training_week_id
  join public.training_programs program on program.id = week.training_program_id
  where program.created_by = pg_temp.athlete(1)), 48::bigint, 'sixteen weeks of three runs');

-- Automatic scoring. Each case uses one 5K session and its own activity.
create temporary table cases as
  select row_number() over (order by scheduled_date) as n, id as prescription_id,
    scheduled_date, target_distance_m as target
  from five_k order by scheduled_date limit 8;
grant select on cases to authenticated;
create function pg_temp.add_activity(p_athlete uuid, p_name text, p_sport text, p_started timestamptz, p_distance int)
returns uuid language sql security definer as $$
  insert into public.activities (athlete_id, source, name, sport_type, started_at, distance_m, duration_sec)
  values (p_athlete, 'MANUAL', p_name, p_sport, p_started, p_distance, 1800) returning id;
$$;
create function pg_temp.claim(p_case int, p_distance numeric, p_day_offset int, p_sport text)
returns uuid language plpgsql as $$
declare v_activity uuid; v_claim uuid; v_case record;
begin
  select * into v_case from cases where n = p_case;
  v_activity := pg_temp.add_activity(auth.uid(), 'Case ' || p_case, p_sport,
    ((v_case.scheduled_date + p_day_offset) + time '06:00') at time zone 'Asia/Jakarta',
    case when p_distance is null then null else floor(v_case.target * p_distance)::int end);
  v_claim := public.create_training_claim_draft(v_case.prescription_id, array[v_activity]);
  perform public.submit_training_claim(v_claim);
  return v_claim;
end;
$$;
create function pg_temp.result_of(p_claim uuid) returns text language sql as $$
  select result from public.claim_validations where claim_id = p_claim;
$$;
set local role authenticated;
select pg_temp.act_as(3);
select is(pg_temp.result_of(pg_temp.claim(1, 1.0, 0, 'RUNNING')), 'VERIFIED', 'full distance is verified');
select is(pg_temp.result_of(pg_temp.claim(2, 0.9, 1, 'RUNNING')), 'VERIFIED', '90 percent one day late is verified');
select is(pg_temp.result_of(pg_temp.claim(3, 0.89, -1, 'RUNNING')), 'PARTIAL', '89 percent is partial');
select is(pg_temp.result_of(pg_temp.claim(4, 0.5, 0, 'RUNNING')), 'PARTIAL', '50 percent is partial');
select is(pg_temp.result_of(pg_temp.claim(5, 0.49, 0, 'RUNNING')), 'REJECTED', 'below 50 percent is rejected');
select pg_temp.rejects($$select pg_temp.claim(6, 1.0, 2, 'RUNNING')$$, 'an activity two days away is refused');
select pg_temp.rejects($$select pg_temp.claim(6, 1.0, 0, 'CYCLING')$$, 'a different sport is refused');
select pg_temp.rejects($$select pg_temp.claim(6, null, 0, 'RUNNING')$$, 'a missing distance is refused');
select is((select count(*) from public.claim_validations where evaluation_source <> 'AUTOMATIC'
  or result = 'NEEDS_REVIEW'), 0::bigint, 'no preset claim waits for a Coach');

select pg_temp.act_as(2);
select is((select count(*) from public.training_claims), 0::bigint, 'Coach cannot read preset claims');
select is((select count(*) from public.activities), 0::bigint, 'Coach cannot read preset evidence');

-- Closing a preset without a Coach.
select pg_temp.rejects($$select public.cancel_own_preset_program(
  (select id from public.training_programs where created_by = pg_temp.athlete(1)))$$,
  'Coach cannot use the Athlete cancellation');
select pg_temp.act_as(1);
select pg_temp.rejects($$select public.complete_own_preset_race_goal('b2300000-0000-4000-8000-000000000001')$$,
  'a goal cannot be completed before race day');
select ok(public.cancel_own_preset_program(
  (select id from public.training_programs where created_by = auth.uid())) is not null,
  'Athlete cancels own preset');
select is((select status from public.training_programs where created_by = auth.uid()), 'CANCELLED', 'program is cancelled');
select ok(public.select_training_preset('21K', 'b2300000-0000-4000-8000-000000000001',
  12, '{1,3,5,6}', 6, 22000, 9000) is not null, 'Athlete can choose again after cancelling');
reset role;
update public.races set event_date = current_date - 1 where id = 'b2200000-0000-4000-8000-000000000002';
set local role authenticated;
select pg_temp.act_as(1);
select pg_temp.rejects($$select public.complete_own_preset_race_goal('b2300000-0000-4000-8000-000000000004')$$,
  'another Athlete goal cannot be completed');
select pg_temp.act_as(4);
select ok(public.complete_own_preset_race_goal('b2300000-0000-4000-8000-000000000004') is not null,
  'Athlete completes own preset goal after race day');

reset role;
select is((select count(*) from public.notifications
  where recipient_user_id = pg_temp.athlete(4) and type = 'PROGRAM_PUBLISHED' and body not like '%coach%'),
  1::bigint, 'preset notice does not mention a coach');

select * from finish();
rollback;
