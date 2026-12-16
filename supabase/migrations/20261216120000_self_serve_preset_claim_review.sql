begin;

-- Coaches can review submitted claims from self-selected presets as well as their own programs.
-- No Coach-Athlete assignment relation exists; this is limited to recorded preset selections.
create or replace function public.can_review_training_claim(p_claim_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1
    from public.training_claims claim
    join public.training_prescriptions prescription on prescription.id = claim.prescription_id
    join public.training_weeks week on week.id = prescription.training_week_id
    join public.training_programs program on program.id = week.training_program_id
    where claim.id = p_claim_id
      and claim.status = 'SUBMITTED'
      and (
        public.has_role('ADMIN')
        or (
          public.has_role('COACH')
          and (
            program.created_by = auth.uid()
            or exists (
              select 1 from public.half_marathon_preset_requests selection
              where selection.program_id = program.id and selection.status = 'SELECTED'
            )
          )
        )
      )
  );
$$;

commit;
