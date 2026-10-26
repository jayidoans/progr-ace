import { buildScheduleRevisionWorkbook } from "@/src/features/training-schedule-revision/template";
import { loadRevisionPrescriptions, nextIsoDate } from "@/src/features/training-schedule-revision/server";
import { getApplicationToday } from "@/src/features/demo/server";

export const runtime = "nodejs";

function safeFilename(value: string) {
  return value.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 80) || "training-program";
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ programId: string }> },
) {
  const { programId } = await params;
  const from = new URL(request.url).searchParams.get("from") ?? nextIsoDate(getApplicationToday());
  try {
    const { program, prescriptions } = await loadRevisionPrescriptions(programId, from);
    const workbook = await buildScheduleRevisionWorkbook({
      programName: program.name,
      effectiveDate: from,
      prescriptions,
    });
    return new Response(Uint8Array.from(workbook), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename=ProgrACE-${safeFilename(program.name)}-Schedule-Revision.xlsx`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Schedule revision export is unavailable", { status: 403 });
  }
}
