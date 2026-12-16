begin;

create table public.training_schedule_revision_previews (
  id uuid primary key default gen_random_uuid(),
  training_program_id uuid not null references public.training_programs(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  effective_date date not null,
  source_hash text not null check (source_hash ~ '^[0-9a-f]{64}$'),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  summary jsonb not null check (jsonb_typeof(summary) = 'object'),
  applied_revision_id uuid unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  constraint training_schedule_revision_previews_expiry_check check (expires_at > created_at)
);

create table public.training_schedule_revisions (
  id uuid primary key default gen_random_uuid(),
  training_program_id uuid not null references public.training_programs(id) on delete restrict,
  preview_id uuid not null unique references public.training_schedule_revision_previews(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  source_hash text not null check (source_hash ~ '^[0-9a-f]{64}$'),
  effective_date date not null,
  summary jsonb not null check (jsonb_typeof(summary) = 'object'),
  applied_at timestamptz not null default now()
);

alter table public.training_schedule_revision_previews
  add constraint training_schedule_revision_previews_applied_revision_fkey
  foreign key (applied_revision_id) references public.training_schedule_revisions(id) on delete restrict;

create index training_schedule_revision_previews_creator_idx
  on public.training_schedule_revision_previews (created_by, created_at desc);
create index training_schedule_revision_previews_program_idx
  on public.training_schedule_revision_previews (training_program_id, created_at desc);

alter table public.training_schedule_revision_previews enable row level security;
alter table public.training_schedule_revision_previews force row level security;
alter table public.training_schedule_revisions enable row level security;
alter table public.training_schedule_revisions force row level security;

create policy "training_schedule_revision_previews_select_own"
on public.training_schedule_revision_previews for select to authenticated
using (created_by = (select auth.uid()) and (public.has_role('COACH') or public.has_role('ADMIN')));

create policy "training_schedule_revisions_select_authorized"
on public.training_schedule_revisions for select to authenticated
using (exists (
  select 1 from public.training_programs program
  where program.id = training_schedule_revisions.training_program_id
    and (public.has_role('ADMIN') or (public.has_role('COACH') and program.created_by = (select auth.uid())))
));

revoke all on table public.training_schedule_revision_previews from public, anon, authenticated;
revoke all on table public.training_schedule_revisions from public, anon, authenticated;
grant select on table public.training_schedule_revision_previews to authenticated;
grant select on table public.training_schedule_revisions to authenticated;

create function public.create_training_schedule_revision_preview(
  p_program_id uuid,
  p_effective_date date,
  p_source_hash text,
  p_payload jsonb,
  p_summary jsonb
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_preview_id uuid;
begin
  if auth.uid() is null
    or p_program_id is null
    or p_effective_date is null
    or p_effective_date < current_date
    or p_source_hash is null
    or p_source_hash !~ '^[0-9a-f]{64}$'
    or p_payload is null
    or jsonb_typeof(p_payload) <> 'object'
    or jsonb_typeof(p_payload -> 'operations') is distinct from 'array'
    or (case when jsonb_typeof(p_payload -> 'operations') = 'array' then jsonb_array_length(p_payload -> 'operations') > 500 else false end)
    or p_summary is null
    or jsonb_typeof(p_summary) <> 'object'
    or not public.can_manage_progressive_training_program(p_program_id)
  then
    raise exception 'Schedule revision preview is unavailable' using errcode = '42501';
  end if;
  insert into public.training_schedule_revision_previews (
    training_program_id, created_by, effective_date, source_hash, payload, summary
  ) values (p_program_id, auth.uid(), p_effective_date, p_source_hash, p_payload, p_summary)
  returning id into v_preview_id;
  return v_preview_id;
end;
$$;

create function public.assert_training_schedule_revision_snapshot(
  p_prescription_id uuid,
  p_expected jsonb
)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_expected_updated_at timestamptz;
  v_actual_updated_at timestamptz;
  v_expected_count integer;
  v_actual_count integer;
begin
  if jsonb_typeof(p_expected) <> 'object'
    or jsonb_typeof(p_expected -> 'components') <> 'array'
    or nullif(p_expected ->> 'prescription_updated_at', '') is null
  then
    raise exception 'Schedule revision is stale; prepare a new preview' using errcode = '40001';
  end if;
  begin
    v_expected_updated_at := (p_expected ->> 'prescription_updated_at')::timestamptz;
  exception when others then
    raise exception 'Schedule revision is stale; prepare a new preview' using errcode = '40001';
  end;
  select prescription.updated_at into v_actual_updated_at
  from public.training_prescriptions prescription
  where prescription.id = p_prescription_id;
  if v_actual_updated_at is distinct from v_expected_updated_at then
    raise exception 'Schedule revision is stale; prepare a new preview' using errcode = '40001';
  end if;
  v_expected_count := jsonb_array_length(p_expected -> 'components');
  select count(*) into v_actual_count
  from public.prescription_components component
  where component.prescription_id = p_prescription_id;
  if v_expected_count <> v_actual_count then
    raise exception 'Schedule revision is stale; prepare a new preview' using errcode = '40001';
  end if;
  begin
    if exists (
      with actual_components as (
        select component.id, component.updated_at
        from public.prescription_components component
        where component.prescription_id = p_prescription_id
      )
      select 1
      from jsonb_to_recordset(p_expected -> 'components') as expected(id uuid, updated_at timestamptz)
      full join actual_components actual on actual.id = expected.id
      where expected.id is null or actual.id is null or actual.updated_at is distinct from expected.updated_at
    ) then
      raise exception 'Schedule revision is stale; prepare a new preview' using errcode = '40001';
    end if;
  exception when invalid_text_representation then
    raise exception 'Schedule revision is stale; prepare a new preview' using errcode = '40001';
  end;
end;
$$;

create function public.apply_training_schedule_revision(p_preview_id uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_preview public.training_schedule_revision_previews;
  v_program public.training_programs;
  v_operation jsonb;
  v_action text;
  v_scheduled_date date;
  v_calendar_monday date;
  v_week_start date;
  v_week_end date;
  v_week_number integer;
  v_phase text;
  v_prescription_id uuid;
  v_week public.training_weeks;
  v_existing_week_id uuid;
  v_existing_program_id uuid;
  v_existing_week_start date;
  v_existing_phase text;
  v_existing_planning_status text;
  v_existing_scheduled_date date;
  v_revision_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required' using errcode = '42501';
  end if;
  select * into v_preview
  from public.training_schedule_revision_previews preview
  where preview.id = p_preview_id and preview.created_by = auth.uid()
  for update;
  if v_preview.id is null or not public.can_manage_progressive_training_program(v_preview.training_program_id) then
    raise exception 'Schedule revision is unavailable' using errcode = '42501';
  end if;
  if v_preview.applied_revision_id is not null then
    return v_preview.applied_revision_id;
  end if;
  if v_preview.expires_at <= now()
    or jsonb_typeof(v_preview.payload -> 'operations') is distinct from 'array'
    or (case when jsonb_typeof(v_preview.payload -> 'operations') = 'array' then jsonb_array_length(v_preview.payload -> 'operations') = 0 else true end)
  then
    raise exception 'Schedule revision preview is unavailable' using errcode = '22023';
  end if;
  select * into v_program from public.training_programs program
  where program.id = v_preview.training_program_id for update;

  for v_operation in select value from jsonb_array_elements(v_preview.payload -> 'operations') loop
    v_action := v_operation ->> 'action';
    begin
      v_scheduled_date := (v_operation ->> 'scheduled_date')::date;
      v_week_number := (v_operation ->> 'week_number')::integer;
    exception when others then
      raise exception 'Schedule revision contains invalid session data' using errcode = '22023';
    end;
    v_phase := nullif(trim(v_operation ->> 'phase'), '');
    if v_action is null
      or v_action not in ('ADD', 'UPDATE', 'REMOVE')
      or v_phase is null or char_length(v_phase) > 80
      or v_scheduled_date < current_date
      or v_scheduled_date < v_preview.effective_date
      or v_scheduled_date < v_program.start_date
      or v_scheduled_date > v_program.end_date
    then
      raise exception 'Schedule revision contains an unavailable session change' using errcode = '22023';
    end if;
    v_calendar_monday := v_scheduled_date - (extract(isodow from v_scheduled_date)::integer - 1);
    v_week_start := greatest(v_program.start_date, v_calendar_monday);
    v_week_end := least(v_program.end_date, v_calendar_monday + 6);
    if v_week_number <> ((v_calendar_monday - (v_program.start_date - (extract(isodow from v_program.start_date)::integer - 1))) / 7) + 1 then
      raise exception 'Schedule revision week does not match the program calendar' using errcode = '22023';
    end if;

    if v_action = 'ADD' then
      if nullif(v_operation ->> 'prescription_id', '') is not null or jsonb_typeof(v_operation -> 'components') <> 'array' then
        raise exception 'Schedule revision contains an invalid added session' using errcode = '22023';
      end if;
      insert into public.training_weeks (
        training_program_id, week_number, phase, start_date, end_date, planning_status
      ) values (v_program.id, v_week_number, v_phase, v_week_start, v_week_end, 'PUBLISHED')
      on conflict (training_program_id, start_date) do nothing;
      select * into v_week from public.training_weeks week
      where week.training_program_id = v_program.id and week.start_date = v_week_start
      for update;
      if v_week.id is null then
        raise exception 'Schedule revision week is unavailable' using errcode = '23505';
      end if;
      insert into public.training_prescriptions (
        training_week_id, training_menu, scheduled_date, title, description
      ) values (
        v_week.id, v_operation ->> 'training_menu', v_scheduled_date,
        trim(v_operation ->> 'title'), nullif(trim(v_operation ->> 'description'), '')
      ) returning id into v_prescription_id;
      perform public.insert_weekly_planner_components(v_prescription_id, v_operation -> 'components');
      if v_week.planning_status = 'DRAFT' then
        update public.training_weeks set planning_status = 'PUBLISHED' where id = v_week.id;
      end if;
      continue;
    end if;

    begin
      v_prescription_id := (v_operation ->> 'prescription_id')::uuid;
    exception when others then
      raise exception 'Schedule revision contains an invalid existing session' using errcode = '22023';
    end;
    select
      week.id,
      week.training_program_id,
      week.start_date,
      week.phase,
      week.planning_status,
      prescription.scheduled_date
    into
      v_existing_week_id,
      v_existing_program_id,
      v_existing_week_start,
      v_existing_phase,
      v_existing_planning_status,
      v_existing_scheduled_date
    from public.training_prescriptions prescription
    join public.training_weeks week on week.id = prescription.training_week_id
    where prescription.id = v_prescription_id
    for update of prescription, week;
    if v_existing_week_id is null
      or v_existing_program_id <> v_program.id
      or v_existing_week_start <> v_week_start
      or v_existing_phase <> v_phase
      or v_existing_scheduled_date < current_date
      or exists (select 1 from public.training_claims claim where claim.prescription_id = v_prescription_id)
    then
      raise exception 'Schedule revision session is locked or unavailable' using errcode = '42501';
    end if;
    perform public.assert_training_schedule_revision_snapshot(v_prescription_id, v_operation -> 'expected');
    if v_action = 'REMOVE' then
      delete from public.training_prescriptions prescription where prescription.id = v_prescription_id;
    else
      if jsonb_typeof(v_operation -> 'components') <> 'array' then
        raise exception 'Schedule revision contains invalid workout details' using errcode = '22023';
      end if;
      update public.training_prescriptions prescription
      set training_menu = v_operation ->> 'training_menu',
          scheduled_date = v_scheduled_date,
          title = trim(v_operation ->> 'title'),
          description = nullif(trim(v_operation ->> 'description'), '')
      where prescription.id = v_prescription_id;
      delete from public.prescription_components component where component.prescription_id = v_prescription_id;
      perform public.insert_weekly_planner_components(v_prescription_id, v_operation -> 'components');
      if v_existing_planning_status = 'DRAFT' then
        update public.training_weeks week set planning_status = 'PUBLISHED' where week.id = v_existing_week_id;
      end if;
    end if;
  end loop;

  insert into public.training_schedule_revisions (
    training_program_id, preview_id, created_by, source_hash, effective_date, summary
  ) values (
    v_program.id, v_preview.id, auth.uid(), v_preview.source_hash, v_preview.effective_date, v_preview.summary
  ) returning id into v_revision_id;
  update public.training_schedule_revision_previews preview
  set applied_revision_id = v_revision_id
  where preview.id = v_preview.id;
  return v_revision_id;
end;
$$;

revoke all on function public.create_training_schedule_revision_preview(uuid, date, text, jsonb, jsonb) from public, anon;
revoke all on function public.assert_training_schedule_revision_snapshot(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.apply_training_schedule_revision(uuid) from public, anon;
grant execute on function public.create_training_schedule_revision_preview(uuid, date, text, jsonb, jsonb) to authenticated;
grant execute on function public.apply_training_schedule_revision(uuid) to authenticated;

commit;
