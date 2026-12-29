import "server-only";
import { getApplicationToday } from "@/src/features/demo/server";

import { cookies } from "next/headers";
import { cache } from "react";

import { getCurrentSession, getCurrentUserRoles, requireAuthenticatedSession } from "@/src/features/auth/session";
import { measureAsync, measureSync } from "@/src/features/performance/diagnostics";
import type { Json, Tables } from "@/src/types/database";
import { ACTIVE_MODE_STORAGE_KEY, resolveActiveMode } from "@/src/features/navigation/active-mode";
import {
  materializeProgramCalendar,
  type MaterializedScheduleWeek,
  type WeekPlanningStatus,
} from "@/src/features/training/weekly-planning";
import { selectTrainingScheduleWindow } from "@/src/features/training/calendar/schedule-window";
import type { TrainingScheduleContext } from "@/src/features/training/calendar/training-schedule-utils";

export type TrainingProgram = Tables<"training_programs">;
export type TrainingWeek = Tables<"training_weeks">;
export type TrainingPrescription = Tables<"training_prescriptions">;
export type PrescriptionComponent = Tables<"prescription_components">;
export type TrainingProgramCancellationRequest = Tables<"training_program_cancellation_requests">;
export type TrainingWeekReview = Tables<"training_week_reviews">;
export type TrainingActivityComment = Tables<"training_activity_comments">;

export type ProgramRaceGoal = Pick<
  Tables<"athlete_race_goals">,
  "id" | "athlete_id" | "target_finish_time_sec" | "status" | "completed_at" | "completed_by"
> & {
  athlete: Pick<Tables<"profiles">, "id" | "full_name" | "email">;
  race: Pick<Tables<"races">, "id" | "name" | "event_date" | "distance_m" | "location">;
};

export type TrainingProgramWithGoal = TrainingProgram & { race_goal: ProgramRaceGoal };
export type PrescriptionWithComponents = TrainingPrescription & {
  components: PrescriptionComponent[];
  claim: {
    id: string;
    status: string;
    submitted_at: string | null;
    validation: {
      result: string;
      automatic_result: string;
      evaluation_source: string;
      checks: Pick<
        Tables<"validation_checks">,
        "check_type" | "target_value" | "actual_value" | "result" | "message"
      >[];
    } | null;
    evidence: EvaluationEvidence[];
  } | null;
};
export type EvaluationEvidence = {
  id: string;
  activity: Pick<
    Tables<"activities">,
    "id" | "distance_m" | "duration_sec" | "name" | "notes" | "rpe" | "source" | "sport_type" | "started_at" | "strava_reference_id"
  >;
  comment: Pick<TrainingActivityComment, "id" | "coach_comment" | "reviewed_by" | "updated_at"> | null;
};
export type WeekWithPrescriptions = TrainingWeek & {
  prescriptions: PrescriptionWithComponents[];
  review: Pick<TrainingWeekReview, "id" | "coach_comment" | "fulfillment_rating" | "reviewed_by" | "updated_at"> | null;
};
export type TrainingScheduleWeek = MaterializedScheduleWeek<PrescriptionWithComponents> & {
  review: WeekWithPrescriptions["review"];
};
export type TrainingProgramDetail = TrainingProgramWithGoal & {
  weeks: WeekWithPrescriptions[];
  cancellation_requests: TrainingProgramCancellationRequest[];
};
export type TrainingProgramEditorCatalog = {
  weeks: Array<Pick<TrainingWeek, "id" | "week_number" | "phase"> & {
    prescriptions: Array<Pick<TrainingPrescription, "id" | "scheduled_date" | "title">>;
  }>;
};
export type TrainingScheduleNavigation = {
  context: TrainingScheduleContext;
  isAnchorWeek: boolean;
  nextWeekStart: string | null;
  previousWeekStart: string | null;
  selectedWeekStart: string;
};
export type HomepageTrainingProgram = Pick<
  TrainingProgram,
  "id" | "name" | "start_date" | "end_date" | "status"
> & {
  race_goal: {
    race: Pick<Tables<"races">, "name" | "distance_m">;
  };
};

export type CopyableTrainingProgram = {
  id: string;
  name: string;
  status: string;
  created_by: string;
  start_date: string;
  end_date: string;
  race_goal: {
    id: string;
    athlete_id: string;
    status: string;
    athlete: Pick<Tables<"profiles">, "id" | "full_name" | "email">;
    race: Pick<Tables<"races">, "id" | "name" | "event_date" | "distance_m">;
  };
  weeks: Array<{ id: string; prescriptions: Array<{ id: string }> }>;
};

const goalSelection = `
  id,
  athlete_id,
  target_finish_time_sec,
  status,
  completed_at,
  completed_by,
  athlete:profiles!athlete_race_goals_athlete_id_fkey (id, full_name, email),
  race:races (id, name, event_date, distance_m, location)
`;

const trainingProgramBaseSelection = `
  id,
  race_goal_id,
  name,
  description,
  start_date,
  end_date,
  status,
  created_by,
  evaluation_mode,
  tracking_start_date,
  cancelled_at,
  cancelled_by,
  cancellation_reason,
  cancellation_requests:training_program_cancellation_requests (
    id,
    training_program_id,
    requested_by,
    requested_at,
    request_reason,
    status,
    reviewed_by,
    reviewed_at,
    review_reason,
    created_at,
    updated_at
  ),
  race_goal:athlete_race_goals (${goalSelection})
`;

const trainingProgramWeekSelection = `
    id,
    training_program_id,
    week_number,
    phase,
    planning_status,
    start_date,
    end_date,
    review:training_week_reviews (
      id,
      coach_comment,
      fulfillment_rating,
      reviewed_by,
      updated_at
    ),
    prescriptions:training_prescriptions (
      id,
      training_week_id,
      training_menu,
      scheduled_date,
      title,
      description,
      components:prescription_components (
        id,
        prescription_id,
        sequence_order,
        component_type,
        target_distance_m,
        target_duration_sec,
        repetitions,
        distance_per_rep_m,
        recovery_duration_sec,
        target_pace_min_sec_per_km,
        target_pace_max_sec_per_km,
        instruction
      )
    )
`;

const trainingProgramEditorCatalogSelection = `
  id,
  week_number,
  phase,
  prescriptions:training_prescriptions (id, scheduled_date, title)
`;

async function context() {
  const { supabase, user } = await requireAuthenticatedSession("/dashboard/training");
  const roles = await getCurrentUserRoles();
  const activeMode = resolveActiveMode(
    roles,
    (await cookies()).get(ACTIVE_MODE_STORAGE_KEY)?.value,
  );
  return {
    supabase,
    user,
    userId: user.id,
    roles,
    activeMode,
    isAuthor: activeMode !== "ATHLETE" && (roles.includes("COACH") || roles.includes("ADMIN")),
  };
}

export async function getTrainingDashboardData() {
  const { supabase, userId, roles, isAuthor } = await context();
  const programsQuery = measureAsync(
    { route: "dashboard.training", workflow: "training.dashboard", operation: "programs-query", queryCount: 1 },
    async () => await supabase
      .from("training_programs")
      .select(`*, race_goal:athlete_race_goals (${goalSelection})`)
      .order("start_date", { ascending: false }),
  );
  const raceGoalsQuery = isAuthor
    ? measureAsync(
        { route: "dashboard.training", workflow: "training.dashboard", operation: "active-race-goals-query", queryCount: 1 },
        async () => await supabase
          .from("athlete_race_goals")
          .select(goalSelection)
          .eq("status", "ACTIVE")
          .order("created_at", { ascending: false }),
      )
    : Promise.resolve({ data: [], error: null });
  const [programsResult, goalsResult] = await Promise.all([programsQuery, raceGoalsQuery]);
  if (programsResult.error || goalsResult.error) throw new Error("Unable to load training programs.");

  return {
    userId,
    roles,
    isAuthor,
    programs: programsResult.data as TrainingProgramWithGoal[],
    raceGoals: goalsResult.data as ProgramRaceGoal[],
  };
}

export async function getCopyableTrainingPrograms() {
  const { supabase, userId, roles, isAuthor } = await context();
  if (!isAuthor) return [] as CopyableTrainingProgram[];

  const { data, error } = await supabase
    .from("training_programs")
    .select(`
      id, name, status, created_by, start_date, end_date,
      race_goal:athlete_race_goals (
        id, athlete_id, status,
        athlete:profiles!athlete_race_goals_athlete_id_fkey (id, full_name, email),
        race:races (id, name, event_date, distance_m)
      ),
      weeks:training_weeks (id, prescriptions:training_prescriptions (id))
    `)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Unable to load copyable training programs.");

  const visible = roles.includes("ADMIN")
    ? data
    : data.filter((program) => program.created_by === userId);
  return visible as unknown as CopyableTrainingProgram[];
}

export async function getHomepageTrainingPrograms(): Promise<HomepageTrainingProgram[]> {
  const { supabase, user, authError } = await getCurrentSession();
  if (authError || !user) return [];

  const { data, error } = await supabase
    .from("training_programs")
    .select(`
      id,
      name,
      start_date,
      end_date,
      status,
      race_goal:athlete_race_goals (
        race:races (name, distance_m)
      )
    `)
    .eq("status", "PUBLISHED")
    .order("start_date", { ascending: false })
    .limit(6);
  if (error) throw new Error("Unable to load available training programs.");
  return data as HomepageTrainingProgram[];
}

function sortProgramWeeks(weeks: WeekWithPrescriptions[]) {
  weeks.sort((a, b) => a.week_number - b.week_number);
  weeks.forEach((week) => {
    week.prescriptions.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
    week.prescriptions.forEach((prescription) =>
      prescription.components.sort((a, b) => a.sequence_order - b.sequence_order),
    );
  });
}

export const getTrainingProgram = cache(async (
  programId: string,
  requestedWeekStart: string | null = null,
  focusNextWeek = false,
  today = getApplicationToday(),
) => {
  const { supabase, user, roles, activeMode, isAuthor } = await context();
  const { data, error } = await measureAsync(
    { route: "dashboard.training.program", workflow: "training.program.detail", operation: "program-metadata-query", queryCount: 1 },
    async () => await supabase
      .from("training_programs")
      .select(trainingProgramBaseSelection)
      .eq("id", programId)
      .maybeSingle(),
  );
  if (error) throw new Error("Unable to load the training program.");
  if (!data) return {
    program: null,
    scheduleNavigation: null,
    scheduleWeeks: [],
    editingCatalog: null,
    user,
    roles,
    activeMode,
    isAuthor: false,
    canEdit: false,
    canPlan: false,
  };

  const program = { ...(data as unknown as Omit<TrainingProgramDetail, "weeks">), weeks: [] as WeekWithPrescriptions[] };
  program.cancellation_requests ??= [];
  const canEdit = program.status === "DRAFT" && (roles.includes("ADMIN") || program.created_by === user.id);
  measureSync(
    { route: "dashboard.training.program", workflow: "training.program.detail", operation: "sort-program-data" },
    () => {
      program.cancellation_requests.sort((left, right) =>
        right.requested_at.localeCompare(left.requested_at) || right.id.localeCompare(left.id),
      );
    },
  );

  const window = selectTrainingScheduleWindow<PrescriptionWithComponents>(
    program.start_date,
    program.end_date,
    today,
    requestedWeekStart,
    focusNextWeek,
  );
  const weekStarts = [window.selected.start_date, window.next?.start_date].filter(
    (startDate): startDate is string => Boolean(startDate),
  );
  const { data: windowWeeks, error: windowWeeksError } = await measureAsync(
    { route: "dashboard.training.program", workflow: "training.program.detail", operation: "schedule-weeks-query", queryCount: 1 },
    async () => await supabase
      .from("training_weeks")
      .select(trainingProgramWeekSelection)
      .eq("training_program_id", programId)
      .in("start_date", weekStarts)
      .order("start_date", { ascending: true }),
  );
  if (windowWeeksError) throw new Error("Unable to load the selected training weeks.");
  const loadedWeeks = (windowWeeks ?? []) as unknown as WeekWithPrescriptions[];
  sortProgramWeeks(loadedWeeks);

  const prescriptionIds = loadedWeeks.flatMap((week) =>
    week.prescriptions.map((prescription) => prescription.id),
  );
  const claimByPrescription = new Map<string, PrescriptionWithComponents["claim"]>();
  if (prescriptionIds.length > 0) {
    const { data: claims, error: claimError } = await measureAsync(
      { route: "dashboard.training.program", workflow: "training.program.detail", operation: "claims-query", queryCount: 1 },
      async () => await supabase
        .from("training_claims")
        .select("id, prescription_id, status, submitted_at, validation:claim_validations(result, automatic_result, evaluation_source, checks:validation_checks(check_type, target_value, actual_value, result, message)), evidence:claim_activities(id, comment:training_activity_comments(id, coach_comment, reviewed_by, updated_at), activity:activities(id, distance_m, duration_sec, name, notes, rpe, source, sport_type, started_at, strava_reference_id))")
        .in("prescription_id", prescriptionIds),
    );
    if (claimError) throw new Error("Unable to load training claim states.");
    claims.forEach((claim) => claimByPrescription.set(claim.prescription_id, claim));
  }
  loadedWeeks.forEach((week) =>
    week.prescriptions.forEach((prescription) => {
      prescription.claim = claimByPrescription.get(prescription.id) ?? null;
    }),
  );

  const reviewByStart = new Map(loadedWeeks.map((week) => [week.start_date, week.review]));
  const scheduleWeeks = measureSync(
    () => ({
      route: "dashboard.training.program",
      workflow: "training.program.detail",
      operation: "materialize-calendar",
      counts: {
        programs: 1,
        weeks: loadedWeeks.length,
        prescriptions: prescriptionIds.length,
        components: loadedWeeks.reduce((total, week) => total + week.prescriptions.reduce(
          (weekTotal, prescription) => weekTotal + prescription.components.length,
          0,
        ), 0),
        claims: claimByPrescription.size,
      },
    }),
    () => materializeProgramCalendar<PrescriptionWithComponents>(
      program.start_date,
      program.end_date,
      loadedWeeks.map((week) => ({
        ...week,
        planning_status: week.planning_status as WeekPlanningStatus,
        prescriptions: week.prescriptions.map((prescription) => ({
          ...prescription,
          claim: prescription.claim,
        })),
      })),
    )
      .filter((week) => week.start_date === window.selected.start_date || week.start_date === window.next?.start_date)
      .map((week) => ({ ...week, review: reviewByStart.get(week.start_date) ?? null })),
  );
  program.weeks = loadedWeeks;

  let editingCatalog: TrainingProgramEditorCatalog | null = null;
  if (canEdit) {
    const { data: catalogWeeks, error: catalogError } = await measureAsync(
      { route: "dashboard.training.program", workflow: "training.program.detail", operation: "draft-editor-catalog-query", queryCount: 1 },
      async () => await supabase
        .from("training_weeks")
        .select(trainingProgramEditorCatalogSelection)
        .eq("training_program_id", programId)
        .order("week_number", { ascending: true }),
    );
    if (catalogError) throw new Error("Unable to load the draft program editor catalog.");
    editingCatalog = { weeks: (catalogWeeks ?? []) as TrainingProgramEditorCatalog["weeks"] };
    editingCatalog.weeks.forEach((week) => {
      week.prescriptions.sort((left, right) =>
        left.scheduled_date.localeCompare(right.scheduled_date) || left.id.localeCompare(right.id),
      );
    });
  }

  const athleteOwnsPublished = roles.includes("ATHLETE")
    && program.race_goal.athlete_id === user.id && program.status === "PUBLISHED";
  let uncoached = false;
  if (athleteOwnsPublished && program.evaluation_mode === "COACH") {
    const { data, error } = await supabase.rpc("own_program_is_uncoached", { p_program_id: program.id });
    if (error) throw new Error("Unable to load the training program.");
    uncoached = data;
  }

  return {
    program,
    scheduleWeeks,
    scheduleNavigation: {
      context: window.anchorContext,
      isAnchorWeek: window.selectedIndex === window.anchorIndex,
      previousWeekStart: window.previous?.start_date ?? null,
      nextWeekStart: window.next?.start_date ?? null,
      selectedWeekStart: window.selected.start_date,
    } satisfies TrainingScheduleNavigation,
    editingCatalog,
    user,
    roles,
    activeMode,
    isAuthor,
    canEdit,
    canDeleteDraft:
      program.status === "DRAFT"
      && (roles.includes("ADMIN") || (roles.includes("COACH") && program.created_by === user.id)),
    canManageCancellation:
      (roles.includes("ADMIN") || (roles.includes("COACH") && program.created_by === user.id))
      && program.status === "PUBLISHED",
    canRequestCancellation: athleteOwnsPublished && program.evaluation_mode === "COACH" && !uncoached,
    canCancelOwnPreset: athleteOwnsPublished && (program.evaluation_mode === "AUTOMATIC" || uncoached),
    canFinishProgram:
      program.status === "PUBLISHED"
      && program.race_goal.status === "ACTIVE"
      && program.race_goal.race.event_date <= today
      && activeMode !== "ATHLETE"
      && program.race_goal.athlete_id !== user.id
      && (roles.includes("ADMIN") || (roles.includes("COACH") && program.created_by === user.id)),
    canPlan:
      program.status === "PUBLISHED"
      && program.race_goal.status === "ACTIVE"
      && activeMode !== "ATHLETE"
      && (roles.includes("ADMIN") || (roles.includes("COACH") && program.created_by === user.id)),
    canReviewCurrentWeek:
      program.status === "PUBLISHED"
      && program.evaluation_mode === "COACH"
      && (roles.includes("ADMIN") || (roles.includes("COACH") && program.created_by === user.id)),
    canClaim: program.status === "PUBLISHED" && program.race_goal.athlete_id === user.id,
  };
});

export async function getTrainingImportPreview(previewId: string) {
  const { supabase, isAuthor } = await context();
  if (!isAuthor) return null;
  const { data, error } = await supabase
    .from("training_import_previews")
    .select("id, race_goal_id, template_version, payload, warnings, imported_program_id, expires_at")
    .eq("id", previewId)
    .maybeSingle();
  if (error) throw new Error("Unable to load the training import preview.");
  return data as
    | {
        id: string;
        race_goal_id: string;
        template_version: number;
        payload: Json;
        warnings: Json;
        imported_program_id: string | null;
        expires_at: string;
      }
    | null;
}
