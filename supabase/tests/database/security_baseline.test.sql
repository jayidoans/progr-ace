begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

-- New tables and functions are granted to anon and authenticated by default,
-- so every migration has to revoke. These checks fail when one forgets.
select is_empty($$
  select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
$$, 'every public table has row level security');

select is_empty($$
  select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm')
    and (has_table_privilege('anon', c.oid, 'select, insert, update, delete, truncate')
      or has_any_column_privilege('anon', c.oid, 'select, insert, update'))
$$, 'anonymous visitors have no table access');

select is_empty($$
  select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
$$, 'anonymous visitors cannot call any function');

select is_empty($$
  select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef
    and not coalesce(array_to_string(p.proconfig, ';'), '') like '%search_path=%'
$$, 'every security definer function pins its search_path');

select is_empty($$
  select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p')
    and has_table_privilege('authenticated', c.oid, 'truncate')
$$, 'signed-in users cannot truncate tables');

select is_empty($$
  select a.attname::text from pg_attribute a
  where a.attrelid = 'public.strava_connections'::regclass and a.attnum > 0 and not a.attisdropped
    and (a.attname like '%ciphertext%' or a.attname like '%\_iv')
    and has_column_privilege('authenticated', a.attrelid, a.attnum, 'select')
$$, 'signed-in users cannot read Strava token material');

select * from finish();
rollback;
