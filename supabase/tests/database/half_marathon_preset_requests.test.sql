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

insert into auth.users (id, email, raw_user_meta_data) values
  ('a2100000-0000-4000-8000-000000000001', 'preset-athlete@example.test', '{"full_name":"Preset Athlete"}'),
  ('a2100000-0000-4000-8000-000000000002', 'preset-coach@example.test', '{"full_name":"Preset Coach"}'),
  ('a2100000-0000-4000-8000-000000000003', 'preset-other-athlete@example.test', '{"full_name":"Other Athlete"}');
insert into public.user_roles (user_id, role_id)
select 'a2100000-0000-4000-8000-000000000002', id
from public.roles where name = 'COACH';

-- Saturday race exercises the partial final-week contract.
insert into public.races (id, name, event_date, distance_m)
values ('a2200000-0000-4000-8000-000000000001', 'Preset Half Marathon',
  date_trunc('week', current_date)::date + 13 * 7 + 5, 21097);
insert into public.races (id, name, event_date, distance_m)
values ('a2200000-0000-4000-8000-000000000002', 'Monday Half Marathon',
  date_trunc('week', current_date)::date + 18 * 7, 21097);
insert into public.athlete_race_goals (id, athlete_id, race_id, target_finish_time_sec, status)
values ('a2300000-0000-4000-8000-000000000001',
  'a2100000-0000-4000-8000-000000000001',
  'a2200000-0000-4000-8000-000000000001', 7200, 'ACTIVE');
insert into public.athlete_race_goals (id, athlete_id, race_id, target_finish_time_sec, status)
values ('a2300000-0000-4000-8000-000000000002',
  'a2100000-0000-4000-8000-000000000003',
  'a2200000-0000-4000-8000-000000000002', 7200, 'ACTIVE');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2100000-0000-4000-8000-000000000003', true);
select pg_temp.rejects($$select public.select_half_marathon_preset(
  'a2300000-0000-4000-8000-000000000001', 12, 3, 7, 20000, 8000)$$,
  'another Athlete cannot select a preset for someone else');

select set_config('request.jwt.claim.sub', 'a2100000-0000-4000-8000-000000000002', true);
select pg_temp.rejects($$select public.select_half_marathon_preset(
  'a2300000-0000-4000-8000-000000000001', 12, 3, 7, 20000, 8000)$$,
  'Coach cannot create an Athlete-owned preset');

select set_config('request.jwt.claim.sub', 'a2100000-0000-4000-8000-000000000001', true);
select pg_temp.rejects($$select public.select_half_marathon_preset(
  'a2300000-0000-4000-8000-000000000001', 12, 5, 6, 20000, 8000)$$,
  'invalid five-day baseline does not create a program');
select is((select count(*) from public.training_programs where name like '21K preset%'), 0::bigint,
  'invalid selection is atomic');
select ok(public.select_half_marathon_preset(
  'a2300000-0000-4000-8000-000000000001', 12, 3, 6, 25000, 8000) is not null,
  'Athlete selects own 21K preset immediately');
select is((select count(*) from public.half_marathon_preset_requests), 1::bigint,
  'Athlete sees own selection');
select is((select status from public.half_marathon_preset_requests limit 1), 'SELECTED',
  'selection needs no review');
select is((select reviewed_by from public.half_marathon_preset_requests limit 1), null::uuid,
  'selection has no Coach reviewer');
select is((select status from public.training_programs where name like '21K preset%'), 'PUBLISHED',
  'selected program is published immediately');
select is((select created_by from public.training_programs where name like '21K preset%'),
  'a2100000-0000-4000-8000-000000000001'::uuid, 'Athlete owns selected program');
select is((select count(*) from public.training_weeks week
  join public.training_programs program on program.id = week.training_program_id
  where program.name like '21K preset%' and week.planning_status = 'PUBLISHED'), 12::bigint,
  'all twelve weeks are visible');
select is((select count(*) from public.training_prescriptions prescription
  join public.training_weeks week on week.id = prescription.training_week_id
  join public.training_programs program on program.id = week.training_program_id
  where program.name like '21K preset%'), 36::bigint,
  'all scheduled runs are generated');
select is((select week.end_date from public.training_weeks week
  join public.training_programs program on program.id = week.training_program_id
  where program.name like '21K preset%' and week.week_number = 12),
  date_trunc('week', current_date)::date + 13 * 7 + 5,
  'partial final week ends on Saturday race day');
select is((select prescription.scheduled_date from public.training_prescriptions prescription
  where prescription.title = 'Half marathon race'),
  date_trunc('week', current_date)::date + 13 * 7 + 5,
  'race prescription follows event date');
select is((select count(*) from public.training_prescriptions prescription
  join public.training_weeks week on week.id = prescription.training_week_id
  where week.week_number <= 11 and prescription.training_menu = 'LONG'
    and extract(isodow from prescription.scheduled_date) = 6), 11::bigint,
  'preferred Saturday long runs apply to build weeks');
select ok((select component.target_distance_m from public.prescription_components component
  join public.training_prescriptions prescription on prescription.id = component.prescription_id
  join public.training_weeks week on week.id = prescription.training_week_id
  where week.week_number=11 and prescription.training_menu='LONG')
  < (select component.target_distance_m from public.prescription_components component
  join public.training_prescriptions prescription on prescription.id = component.prescription_id
  join public.training_weeks week on week.id = prescription.training_week_id
  where week.week_number=10 and prescription.training_menu='LONG'),
  'long run reduces in taper week');
select pg_temp.rejects($$select public.select_half_marathon_preset(
  'a2300000-0000-4000-8000-000000000001', 12, 3, 6, 25000, 8000)$$,
  'duplicate selection cannot create another active program');
select is((select count(*) from public.training_programs where name like '21K preset%'), 1::bigint,
  'duplicate attempt leaves one program');
reset role;
insert into public.training_claims (id, athlete_id, prescription_id, status, submitted_at)
values ('a2400000-0000-4000-8000-000000000001',
  'a2100000-0000-4000-8000-000000000001',
  (select id from public.training_prescriptions where title = 'Half marathon race'),
  'SUBMITTED', now());
insert into public.claim_validations (claim_id, automatic_result, result)
values ('a2400000-0000-4000-8000-000000000001', 'NEEDS_REVIEW', 'NEEDS_REVIEW');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2100000-0000-4000-8000-000000000001', true);
select ok(not public.can_review_training_claim('a2400000-0000-4000-8000-000000000001'),
  'Athlete cannot review their own submitted claim');
select set_config('request.jwt.claim.sub', 'a2100000-0000-4000-8000-000000000002', true);
select ok(public.can_review_training_claim('a2400000-0000-4000-8000-000000000001'),
  'Coach can review a submitted claim from an Athlete-selected preset');
select is((select count(*) from public.claim_validations), 1::bigint,
  'preset claim appears in Coach review queue');
select is((public.review_training_claim('a2400000-0000-4000-8000-000000000001',
  'VERIFIED', null)).result, 'VERIFIED',
  'Coach can record the final claim decision');
select set_config('request.jwt.claim.sub', 'a2100000-0000-4000-8000-000000000001', true);
select pg_temp.rejects($$insert into public.half_marathon_preset_requests
  (race_goal_id, athlete_id, duration_weeks, running_days, long_run_day,
    weekly_distance_m, recent_long_run_m, status, program_id)
  values ('a2300000-0000-4000-8000-000000000001',
    'a2100000-0000-4000-8000-000000000001', 12, 3, 6, 25000, 8000,
    'SELECTED', (select id from public.training_programs where name like '21K preset%'))$$,
  'Athlete cannot forge a selection record');
select ok(to_regprocedure('public.request_half_marathon_preset(uuid,integer,integer,integer,integer,integer)') is null,
  'old request RPC is removed');
select ok(to_regprocedure('public.review_half_marathon_preset_request(uuid,boolean)') is null,
  'Coach approval RPC is removed');

select set_config('request.jwt.claim.sub', 'a2100000-0000-4000-8000-000000000003', true);
select is((select count(*) from public.half_marathon_preset_requests), 0::bigint,
  'another Athlete cannot read the selection');
select ok(public.select_half_marathon_preset(
  'a2300000-0000-4000-8000-000000000002', 16, 5, 2, 30000, 10000) is not null,
  'second Athlete selects a 16-week, five-day preset');
select is((select count(*) from public.training_weeks week
  join public.training_programs program on program.id = week.training_program_id
  where program.name like '21K preset · Monday%' and week.planning_status = 'PUBLISHED'), 16::bigint,
  '16-week option publishes 16 weeks');
select is((select count(*) from public.training_prescriptions prescription
  join public.training_weeks week on week.id = prescription.training_week_id
  join public.training_programs program on program.id = week.training_program_id
  where program.name like '21K preset · Monday%'), 76::bigint,
  'five-day option creates five runs per build week and Monday race');
select is((select count(*) from public.training_prescriptions prescription
  join public.training_weeks week on week.id = prescription.training_week_id
  join public.training_programs program on program.id = week.training_program_id
  where program.name like '21K preset · Monday%' and week.week_number <= 15
    and prescription.training_menu='LONG'
    and extract(isodow from prescription.scheduled_date)=2), 15::bigint,
  'Tuesday long-run preference applies throughout the build');
select is((select count(*) from public.training_prescriptions prescription
  join public.training_weeks week on week.id = prescription.training_week_id
  join public.training_programs program on program.id = week.training_program_id
  where program.name like '21K preset · Monday%' and week.week_number <= 15
    and extract(isodow from prescription.scheduled_date)=3), 0::bigint,
  'five-day plan keeps the day after Tuesday long runs free');

select * from finish();
rollback;
