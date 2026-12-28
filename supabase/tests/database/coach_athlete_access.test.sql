begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(28);

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated', name || '@access.test', 'x', now(), '{}',
  jsonb_build_object('full_name', name), now(), now()
from (values
  ('a1000000-0000-4000-8000-000000000001', 'coach'),
  ('a1000000-0000-4000-8000-000000000002', 'other-coach'),
  ('a1000000-0000-4000-8000-000000000003', 'coached'),
  ('a1000000-0000-4000-8000-000000000004', 'solo')
) as people(id, name);
insert into public.user_roles (user_id, role_id)
select user_id::uuid, roles.id from (values
  ('a1000000-0000-4000-8000-000000000001'), ('a1000000-0000-4000-8000-000000000002')
) as coaches(user_id) join public.roles on roles.name = 'COACH';

insert into public.races (id, name, event_date, distance_m, created_by, is_personal) values
  ('a2000000-0000-4000-8000-000000000003', 'Coached target', current_date + 120, 10000, 'a1000000-0000-4000-8000-000000000003', true),
  ('a2000000-0000-4000-8000-000000000004', 'Solo target', current_date + 120, 10000, 'a1000000-0000-4000-8000-000000000004', true);
insert into public.athlete_race_goals (id, athlete_id, race_id, status, notes) values
  ('a3000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000003', 'a2000000-0000-4000-8000-000000000003', 'ACTIVE', 'private'),
  ('a3000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000004', 'a2000000-0000-4000-8000-000000000004', 'ACTIVE', 'private');

create function pg_temp.act_as(p_id text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p_id, true),
    set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
set local role authenticated;

-- Before anyone chooses them, a Coach sees neither athlete.
select pg_temp.act_as('a1000000-0000-4000-8000-000000000001');
select is((select count(*) from profiles where id::text like 'a1%' and id <> auth.uid()), 0::bigint, 'coach sees no profiles');
select is((select count(*) from athlete_race_goals where id::text like 'a3%'), 0::bigint, 'coach sees no race goals');
select is((select count(*) from races where id::text like 'a2%'), 0::bigint, 'coach sees no personal races');
select throws_ok($$
  insert into training_programs (race_goal_id, name, start_date, end_date, status, created_by)
  values ('a3000000-0000-4000-8000-000000000003', 'Uninvited', current_date, current_date + 6, 'DRAFT', auth.uid())
$$, '42501', null, 'coach cannot plan for an athlete who did not choose them');
select throws_ok($$ insert into coach_athletes values (auth.uid(), 'a1000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'coach cannot connect themselves');
select throws_ok($$ select add_my_coach('a1000000-0000-4000-8000-000000000001') $$,
  '42501', null, 'the athlete function does not connect a coach to themselves');

-- The athlete chooses.
select pg_temp.act_as('a1000000-0000-4000-8000-000000000003');
select ok((select count(*) >= 2 from list_coaches()), 'athlete can list coaches');
select throws_ok($$ select add_my_coach('a1000000-0000-4000-8000-000000000004') $$,
  '42501', null, 'only a Coach can be chosen');
select lives_ok($$ select add_my_coach('a1000000-0000-4000-8000-000000000001') $$, 'athlete adds a coach');

select pg_temp.act_as('a1000000-0000-4000-8000-000000000001');
select results_eq($$ select id::text from profiles where id::text like 'a1%' and id <> auth.uid() $$,
  array['a1000000-0000-4000-8000-000000000003'], 'coach sees only the athlete who chose them');
select is((select count(*) from athlete_race_goals where id::text like 'a3%'), 1::bigint, 'coach sees that race goal only');
select is((select count(*) from races where id::text like 'a2%'), 1::bigint, 'coach sees that personal race only');
select lives_ok($$
  insert into training_programs (race_goal_id, name, start_date, end_date, status, created_by)
  values ('a3000000-0000-4000-8000-000000000003', 'Invited', current_date, current_date + 6, 'DRAFT', auth.uid())
$$, 'coach can plan for their athlete');
select throws_ok($$
  insert into training_programs (race_goal_id, name, start_date, end_date, status, created_by)
  values ('a3000000-0000-4000-8000-000000000004', 'Uninvited', current_date, current_date + 6, 'DRAFT', auth.uid())
$$, '42501', null, 'the other athlete stays out of reach');

select pg_temp.act_as('a1000000-0000-4000-8000-000000000002');
select is((select count(*) from athlete_race_goals where id::text like 'a3%'), 0::bigint, 'another coach sees nothing');
select is((select count(*) from coach_athletes where athlete_id = 'a1000000-0000-4000-8000-000000000003'), 0::bigint, 'another coach cannot see the connection');

reset role;
update training_programs set status = 'PUBLISHED' where name = 'Invited';
select set_config('test.program', (select id::text from training_programs where name = 'Invited'), true);
set local role authenticated;
select pg_temp.act_as('a1000000-0000-4000-8000-000000000003');
select is(own_program_is_uncoached(current_setting('test.program')::uuid), false, 'program is coached while connected');
select throws_ok($$ select cancel_own_preset_program(current_setting('test.program')::uuid) $$,
  '42501', null, 'a coached program still needs the coach to approve cancellation');
select lives_ok($$ select remove_my_coach('a1000000-0000-4000-8000-000000000001') $$, 'athlete removes the coach');
select is(own_program_is_uncoached(current_setting('test.program')::uuid), true, 'program is now uncoached');

select pg_temp.act_as('a1000000-0000-4000-8000-000000000001');
select is((select count(*) from profiles where id = 'a1000000-0000-4000-8000-000000000003'), 0::bigint, 'removed coach loses the profile');
select is((select count(*) from athlete_race_goals where id::text like 'a3%'), 0::bigint, 'removed coach loses the race goal');
select is((select count(*) from training_programs where name = 'Invited'), 0::bigint, 'removed coach loses the program');
select throws_ok($$ select get_authorized_program_claim_states(array[]::uuid[]) $$, '22023', null, 'claim state input is still validated');
select is_empty($$ select * from get_authorized_program_claim_states(array[current_setting('test.program')::uuid]) $$,
  'removed coach gets no claim states');

select pg_temp.act_as('a1000000-0000-4000-8000-000000000003');
select is((select count(*) from training_programs where name = 'Invited'), 1::bigint, 'athlete keeps the program');
select lives_ok($$ select cancel_own_preset_program(current_setting('test.program')::uuid) $$,
  'athlete can end an uncoached program alone');

reset role;
select is((select status from training_programs where name = 'Invited'), 'CANCELLED', 'the program ended');
select * from finish();
rollback;
