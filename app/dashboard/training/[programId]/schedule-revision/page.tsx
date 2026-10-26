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
        <Link className="text-sm font-semibold text-indigo-700 hover:text-indigo-500" href={`/dashboard/training/${programId}`}>← Training program</Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-indigo-600">Schedule revision</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-950">Update remaining training</h1>
        <p className="mt-2 max-w-2xl text-gray-600">Export the current schedule, edit only the remaining sessions, then preview every addition, update, and removal before it is applied.</p>
      </header>

      {query.error ? <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{errors[query.error] ?? "The requested schedule revision failed."}{query.detail ? ` ${query.detail}` : ""}</p> : null}

      <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-xl font-bold text-gray-950">1. Export the remaining schedule</h2>
        <p className="mt-2 text-sm text-gray-600">The exported workbook contains protected session identifiers. Do not edit the hidden Prescription ID column.</p>
        <form action={exportPath} className="mt-5 flex flex-wrap items-end gap-3" method="get">
          <label className="text-sm font-medium text-gray-800">First editable date<input className="mt-1 block min-h-11 rounded-md border border-gray-300 bg-white px-3 py-2" defaultValue={defaultDate} max={context.program.end_date} min={defaultDate} name="from" required type="date" /></label>
          <button className="min-h-11 rounded-md border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50" type="submit">Download revision workbook</button>
        </form>
      </section>

      <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <h2 className="text-xl font-bold text-gray-950">2. Upload for preview</h2>
        <p className="mt-2 text-sm text-gray-600">Use `KEEP` for unchanged sessions, `UPDATE` for edits, `ADD` for new sessions, and `REMOVE` only for future sessions without a Claim.</p>
        <form action={previewTrainingScheduleRevision} className="mt-5 grid gap-4 sm:grid-cols-2">
          <input name="programId" type="hidden" value={programId} />
          <label className="text-sm font-medium text-gray-800">First editable date<input className="mt-1 block min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2" defaultValue={defaultDate} max={context.program.end_date} min={defaultDate} name="effectiveDate" required type="date" /></label>
          <label className="text-sm font-medium text-gray-800">Revision workbook<input accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="mt-1 block min-h-11 w-full rounded-md border border-gray-300 bg-white px-3 py-2" name="workbook" required type="file" /></label>
          <div className="sm:col-span-2"><button className="min-h-11 rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500" type="submit">Create revision preview</button></div>
        </form>
      </section>

      {preview && summary ? <section className="rounded-xl border border-amber-200 bg-amber-50 p-6" aria-live="polite">
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-700">Preview expires {new Date(preview.expires_at).toLocaleString()}</p>
        <h2 className="mt-2 text-xl font-bold text-gray-950">3. Confirm changes</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {[["Add", summary.added ?? 0], ["Update", summary.updated ?? 0], ["Remove", summary.removed ?? 0], ["Unchanged", summary.unchanged ?? 0]].map(([label, value]) => <div className="rounded-lg bg-white p-3" key={String(label)}><p className="text-xs font-bold uppercase text-gray-500">{label}</p><p className="mt-1 text-2xl font-bold text-gray-950">{value}</p></div>)}
        </div>
        {(summary.locked?.length ?? 0) > 0 ? <div className="mt-5 rounded-lg bg-white p-4"><p className="font-semibold text-gray-950">Locked sessions</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">{summary.locked!.map((item, index) => <li key={`${item.title}-${index}`}>{item.title ?? "Session"}: {item.reason ?? "Locked"}</li>)}</ul></div> : null}
        {preview.applied_revision_id ? <p className="mt-5 font-semibold text-emerald-700">This preview has already been applied.</p> : <form action={applyTrainingScheduleRevision} className="mt-5 space-y-4"><input name="programId" type="hidden" value={programId} /><input name="previewId" type="hidden" value={preview.id} /><label className="flex gap-3 text-sm text-gray-800"><input className="mt-1 h-4 w-4" name="confirmed" required type="checkbox" value="yes" />I reviewed the additions, updates, and removals. Apply this schedule revision.</label><button className="min-h-11 rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500" type="submit">Apply schedule revision</button></form>}
      </section> : null}
    </div>
  );
}
