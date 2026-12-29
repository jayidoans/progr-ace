begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(29);

insert into auth.users (id, email, raw_user_meta_data) values
  ('5c000000-0000-4000-8000-000000000001', 'sc-athlete@example.test', '{"full_name":"SC Athlete"}'),
  ('5c000000-0000-4000-8000-000000000002', 'sc-coach@example.test', '{"full_name":"SC Coach"}');
insert into public.user_roles (user_id, role_id)
select '5c000000-0000-4000-8000-000000000002', id from public.roles where name = 'COACH' on conflict do nothing;
insert into public.coach_athletes (coach_id, athlete_id)
values ('5c000000-0000-4000-8000-000000000002', '5c000000-0000-4000-8000-000000000001');
insert into public.races (id, name, event_date, distance_m)
values ('5c100000-0000-4000-8000-000000000001', 'SC Race', '2027-06-06', 10000);
insert into public.athlete_race_goals (id, athlete_id, race_id, status)
values ('5c200000-0000-4000-8000-000000000001', '5c000000-0000-4000-8000-000000000001', '5c100000-0000-4000-8000-000000000001', 'ACTIVE');
insert into public.training_programs (id, race_goal_id, name, start_date, end_date, created_by)
values ('5c300000-0000-4000-8000-000000000001', '5c200000-0000-4000-8000-000000000001', 'SC Program', '2027-02-01', '2027-02-07', '5c000000-0000-4000-8000-000000000002');
insert into public.training_weeks (id, training_program_id, week_number, phase, start_date, end_date)
values ('5c400000-0000-4000-8000-000000000001', '5c300000-0000-4000-8000-000000000001', 1, 'Base', '2027-02-01', '2027-02-07');
insert into public.training_prescriptions (id, training_week_id, training_menu, scheduled_date, title)
values ('5c500000-0000-4000-8000-000000000001', '5c400000-0000-4000-8000-000000000001', 'EASY', '2027-02-02', 'SC session');

update public.training_weeks set planning_status = 'PUBLISHED' where id = '5c400000-0000-4000-8000-000000000001';
update public.training_programs set status = 'PUBLISHED' where id = '5c300000-0000-4000-8000-000000000001';

insert into public.activities (id, athlete_id, name, sport_type, started_at, distance_m, duration_sec, notes, source, external_activity_id, raw_data, strava_fetched_at) values
  ('5c600000-0000-4000-8000-000000000001', '5c000000-0000-4000-8000-000000000001', 'Old Strava', 'RUNNING', '2027-02-02T06:00:00Z', 5000, 1800, null, 'STRAVA', '900001', '{}', now() - interval '8 days'),
  ('5c600000-0000-4000-8000-000000000002', '5c000000-0000-4000-8000-000000000001', 'Fresh Strava', 'RUNNING', '2027-02-02T06:00:00Z', 5000, 1800, null, 'STRAVA', '900002', '{}', now()),
  ('5c600000-0000-4000-8000-000000000003', '5c000000-0000-4000-8000-000000000001', 'Submitted Strava', 'RUNNING', '2027-02-02T06:00:00Z', 5000, 1800, 'My note', 'STRAVA', '900003', '{}', now());
insert into public.training_claims (id, athlete_id, prescription_id)
values ('5c700000-0000-4000-8000-000000000001', '5c000000-0000-4000-8000-000000000001', '5c500000-0000-4000-8000-000000000001');

select throws_ok(
  $$ insert into public.claim_activities (claim_id, activity_id) values ('5c700000-0000-4000-8000-000000000001', '5c600000-0000-4000-8000-000000000002') $$,
  '23514', 'STRAVA_EVIDENCE_PRIVATE', 'Strava data cannot support a coach-reviewed session');

-- Evidence attached before the rule existed.
alter table public.claim_activities disable trigger claim_activities_keep_strava_private;
insert into public.claim_activities (claim_id, activity_id)
values ('5c700000-0000-4000-8000-000000000001', '5c600000-0000-4000-8000-000000000003');
alter table public.claim_activities enable trigger claim_activities_keep_strava_private;
update public.training_claims set status = 'SUBMITTED', submitted_at = now()
where id = '5c700000-0000-4000-8000-000000000001';

set local role authenticated;
select set_config('request.jwt.claim.sub', '5c000000-0000-4000-8000-000000000002', true);
select is((select count(*) from public.activities where athlete_id = '5c000000-0000-4000-8000-000000000001'), 0::bigint, 'Coach sees no Strava activity');
select is((select count(*) from public.claim_activities where claim_id = '5c700000-0000-4000-8000-000000000001'), 0::bigint, 'Coach sees no Strava evidence link');
select throws_ok($$ select public.purge_expired_strava_data() $$, '42501', null, 'browser users cannot run the purge');
select throws_ok($$ select public.delete_strava_data('5c000000-0000-4000-8000-000000000001', 'REVOKED') $$, '42501', null, 'browser users cannot delete for another athlete');
select throws_ok($$ select * from public.strava_webhook_events $$, '42501', null, 'webhook events are server only');
reset role;
set local role anon;
select throws_ok($$ select public.record_strava_consent('v1') $$, '42501', null, 'anonymous callers cannot record consent');
reset role;
set local role authenticated;

select set_config('request.jwt.claim.sub', '5c000000-0000-4000-8000-000000000001', true);
select is((select count(*) from public.activities), 3::bigint, 'Athlete sees own Strava activities');
select lives_ok($$ select public.record_strava_consent('v1') $$, 'Athlete records consent');
select is((select version from public.strava_consents), 'v1', 'consent is readable by its owner');
reset role;

set local role service_role;
select is(public.purge_expired_strava_data(), 1, 'only data older than seven days is purged');
reset role;
select is((select count(*) from public.activities where id = '5c600000-0000-4000-8000-000000000001'), 0::bigint, 'unused expired activity is deleted');

set local role service_role;
select is(public.delete_strava_data('5c000000-0000-4000-8000-000000000001', 'DISCONNECT'), 2, 'disconnect removes the rest');
reset role;
select is((select count(*) from public.activities where id = '5c600000-0000-4000-8000-000000000002'), 0::bigint, 'unsubmitted activity is deleted');
select results_eq(
  $$ select name, distance_m, duration_sec, notes, external_activity_id like 'redacted-%', strava_redacted_at is not null
     from public.activities where id = '5c600000-0000-4000-8000-000000000003' $$,
  $$ values ('Strava data removed'::text, null::integer, null::integer, 'My note'::text, true, true) $$,
  'submitted evidence is emptied and keeps only the athlete note');
select is((select count(*) from public.validation_checks c join public.claim_validations v on v.id = c.validation_id
  where v.claim_id = '5c700000-0000-4000-8000-000000000001' and (c.actual_value is not null or c.actual_text is not null)), 0::bigint,
  'numbers derived from Strava are removed');
select is((select status from public.training_claims where id = '5c700000-0000-4000-8000-000000000001'), 'SUBMITTED', 'session history stays');
select is((select removed_count from public.strava_deletion_log where athlete_id = '5c000000-0000-4000-8000-000000000001'), 2, 'deletion is confirmed');
select throws_ok(
  $$ update public.activities set distance_m = 1 where id = '5c600000-0000-4000-8000-000000000003' $$,
  '23514', 'Submitted activity evidence is immutable', 'submitted evidence stays immutable otherwise');

-- A run the athlete confirms becomes their own record.
insert into public.activities (id, athlete_id, name, sport_type, started_at, distance_m, duration_sec, average_hr_bpm, source, external_activity_id, raw_data) values
  ('5c600000-0000-4000-8000-000000000004', '5c000000-0000-4000-8000-000000000001', 'Cached run', 'RUNNING', '2027-02-03T06:00:00Z', 7000, 2500, 150, 'STRAVA', '900004', '{}');
set local role authenticated;
select set_config('request.jwt.claim.sub', '5c000000-0000-4000-8000-000000000001', true);
select throws_ok($$ select public.confirm_strava_activity('5c600000-0000-4000-8000-000000000004', 7000, 2500, null::smallint, null) $$,
  '22023', null, 'RPE is required');
select lives_ok($$ select public.confirm_strava_activity('5c600000-0000-4000-8000-000000000004', 7000, 2500, 6::smallint, 'ok') $$,
  'the athlete confirms a run');
select lives_ok($$ select public.confirm_strava_activity('5c600000-0000-4000-8000-000000000004', 7000, 2500, 6::smallint, 'ok') $$,
  'confirming again is harmless');
select results_eq(
  $$ select source, distance_m, rpe::integer, average_hr_bpm, name from public.activities where strava_reference_id = '900004' $$,
  $$ values ('MANUAL'::text, 7000, 6, null::integer, 'Run'::text) $$,
  'one record, without heart rate or the Strava title');
select set_config('request.jwt.claim.sub', '5c000000-0000-4000-8000-000000000002', true);
select is((select count(*) from public.activities where athlete_id = '5c000000-0000-4000-8000-000000000001' and strava_reference_id is not null),
  0::bigint, 'the coach sees nothing before it is attached to a session');
reset role;
insert into public.training_prescriptions (id, training_week_id, training_menu, scheduled_date, title)
values ('5c500000-0000-4000-8000-000000000002', '5c400000-0000-4000-8000-000000000001', 'EASY', '2027-02-03', 'SC second session');
insert into public.training_claims (id, athlete_id, prescription_id)
values ('5c700000-0000-4000-8000-000000000002', '5c000000-0000-4000-8000-000000000001', '5c500000-0000-4000-8000-000000000002');
insert into public.claim_activities (claim_id, activity_id)
select '5c700000-0000-4000-8000-000000000002', id from public.activities where strava_reference_id = '900004';
update public.training_claims set status = 'SUBMITTED', submitted_at = now() where id = '5c700000-0000-4000-8000-000000000002';
set local role authenticated;
select set_config('request.jwt.claim.sub', '5c000000-0000-4000-8000-000000000002', true);
select results_eq($$ select source, distance_m from public.activities where athlete_id = '5c000000-0000-4000-8000-000000000001' and strava_reference_id is not null $$,
  $$ values ('MANUAL'::text, 7000) $$, 'the coach sees the confirmed record attached to a session');
select throws_ok($$ select public.refill_removed_activity('5c600000-0000-4000-8000-000000000003', 5000, 1800, 5::smallint) $$,
  '42501', null, 'another user cannot refill a record');
select set_config('request.jwt.claim.sub', '5c000000-0000-4000-8000-000000000001', true);
select lives_ok($$ select public.refill_removed_activity('5c600000-0000-4000-8000-000000000003', 5000, 1800, 5::smallint) $$,
  'the athlete types the numbers again');
select results_eq($$ select source, distance_m, strava_reference_id from public.activities where id = '5c600000-0000-4000-8000-000000000003' $$,
  $$ values ('MANUAL'::text, 5000, null::text) $$, 'the session has its distance back');
reset role;
set local role service_role;
select public.delete_strava_data('5c000000-0000-4000-8000-000000000001', 'REVOKED');
reset role;
select is((select count(*) from public.activities where strava_reference_id = '900004'), 0::bigint,
  'revocation also removes confirmed numbers');

select * from finish();
rollback;
