import Link from "next/link";
import { notFound } from "next/navigation";

import { applyTrainingScheduleRevision, previewTrainingScheduleRevision } from "@/src/features/training/actions";
import { getApplicationToday } from "@/src/features/demo/server";
import { nextIsoDate, requireScheduleRevisionProgram } from "@/src/features/training-schedule-revision/server";
import type { Json } from "@/src/types/database";

const errors: Record<string, string> = {
  "invalid-schedule-revision": "Choose a valid effective date and revision workbook.",
  "unsafe-schedule-revision": "The XLSX workbook failed security validation.",
  "schedule-revision-parse-failed": "The revision workbook contains invalid data.",
  "schedule-revision-unavailable": "This training program is unavailable for schedule revision.",
  "schedule-revision-invalid": "The revision contains an invalid or unsafe change.",
  "schedule-revision-no-changes": "No applicable schedule changes were found in this workbook.",
  "schedule-revision-preview-failed": "The schedule revision preview could not be created.",
  "schedule-revision-stale": "The schedule changed after this preview. Export a new workbook and preview it again.",
  "schedule-revision-apply-failed": "The schedule revision could not be applied. Check the preview and try again.",
};

type Summary = { added?: number; updated?: number; removed?: number; unchanged?: number; locked?: Array<{ title?: string; reason?: string }> };

function summaryFromJson(value: Json): Summary {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Summary : {};
}

export default async function ScheduleRevisionPage({
  params,
  searchParams,
}: {
  params: Promise<{ programId: string }>;
  searchParams: Promise<{ preview?: string; error?: string; detail?: string }>;
}) {
  const [{ programId }, query] = await Promise.all([params, searchParams]);
  let context;
  try {
    context = await requireScheduleRevisionProgram(programId);
  } catch {
    notFound();
  }
  const defaultDate = nextIsoDate(getApplicationToday());
  const { data: preview } = query.preview
    ? await context.supabase
      .from("training_schedule_revision_previews")
      .select("id, effective_date, summary, expires_at, applied_revision_id")
      .eq("id", query.preview)
      .eq("training_program_id", programId)
      .maybeSingle()
    : { data: null };
  const summary = preview ? summaryFromJson(preview.summary) : null;
  const exportPath = `/dashboard/training/${programId}/schedule-revision/export`;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header>
        <Link className="text-sm font-semibold text-accent hover:opacity-80" href={`/dashboard/training/${programId}`}>← Training program</Link>
        <h1 className="text-2xl font-semibold text-ink tracking-tight">Update remaining training</h1>
        <p className="mt-2 max-w-2xl text-muted">Export the current schedule, edit only the remaining sessions, then preview every addition, update, and removal before it is applied.</p>
      </header>

      {query.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{errors[query.error] ?? "The requested schedule revision failed."}{query.detail ? ` ${query.detail}` : ""}</p> : null}

      <section className="rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-xl font-semibold text-ink">1. Export the remaining schedule</h2>
        <p className="mt-2 text-sm text-muted">The exported workbook contains protected session identifiers. Do not edit the hidden Prescription ID column.</p>
        <form action={exportPath} className="mt-5 flex flex-wrap items-end gap-3" method="get">
          <label className="text-sm font-medium text-ink">First editable date<input className="mt-1 block min-h-11 rounded-xl border border-line-strong bg-surface px-3 py-2" defaultValue={defaultDate} max={context.program.end_date} min={defaultDate} name="from" required type="date" /></label>
          <button className="min-h-11 rounded-xl border border-accent px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft" type="submit">Download revision workbook</button>
        </form>
      </section>

      <section className="rounded-2xl bg-surface p-6 border border-line">
        <h2 className="text-xl font-semibold text-ink">2. Upload for preview</h2>
        <p className="mt-2 text-sm text-muted">Use `KEEP` for unchanged sessions, `UPDATE` for edits, `ADD` for new sessions, and `REMOVE` only for future sessions without a Claim.</p>
        <form action={previewTrainingScheduleRevision} className="mt-5 grid gap-4 sm:grid-cols-2">
          <input name="programId" type="hidden" value={programId} />
          <label className="text-sm font-medium text-ink">First editable date<input className="mt-1 block min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 py-2" defaultValue={defaultDate} max={context.program.end_date} min={defaultDate} name="effectiveDate" required type="date" /></label>
          <label className="text-sm font-medium text-ink">Revision workbook<input accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="mt-1 block min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 py-2" name="workbook" required type="file" /></label>
          <div className="sm:col-span-2"><button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">Create revision preview</button></div>
        </form>
      </section>

      {preview && summary ? <section className="rounded-2xl border border-warn-line bg-warn-soft p-6" aria-live="polite">
        <p className="text-sm font-semibold text-warn">Preview expires {new Date(preview.expires_at).toLocaleString()}</p>
        <h2 className="mt-2 text-xl font-semibold text-ink">3. Confirm changes</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {[["Add", summary.added ?? 0], ["Update", summary.updated ?? 0], ["Remove", summary.removed ?? 0], ["Unchanged", summary.unchanged ?? 0]].map(([label, value]) => <div className="rounded-xl bg-surface p-3" key={String(label)}><p className="text-xs font-semibold text-muted">{label}</p><p className="mt-1 text-2xl font-semibold text-ink">{value}</p></div>)}
        </div>
        {(summary.locked?.length ?? 0) > 0 ? <div className="mt-5 rounded-2xl bg-surface p-4"><p className="font-semibold text-ink">Locked sessions</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">{summary.locked!.map((item, index) => <li key={`${item.title}-${index}`}>{item.title ?? "Session"}: {item.reason ?? "Locked"}</li>)}</ul></div> : null}
        {preview.applied_revision_id ? <p className="mt-5 font-semibold text-accent">This preview has already been applied.</p> : <form action={applyTrainingScheduleRevision} className="mt-5 space-y-4"><input name="programId" type="hidden" value={programId} /><input name="previewId" type="hidden" value={preview.id} /><label className="flex gap-3 text-sm text-ink"><input className="mt-1 h-4 w-4" name="confirmed" required type="checkbox" value="yes" />I reviewed the additions, updates, and removals. Apply this schedule revision.</label><button className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:opacity-90" type="submit">Apply schedule revision</button></form>}
      </section> : null}
    </div>
  );
}
