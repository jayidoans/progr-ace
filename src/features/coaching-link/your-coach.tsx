import { addCoach, removeCoach } from "./actions";
import { createClient } from "@/src/lib/supabase/server";

const feedback: Record<string, string> = {
  added: "Coach added. They can now see your race goals and plan your training.",
  removed: "Coach removed. They can no longer see your data.",
  failed: "That change could not be saved. Please try again.",
};

export async function YourCoach({ result }: { result?: string }) {
  const supabase = await createClient();
  const { data: coaches, error } = await supabase.rpc("list_coaches");
  if (error) throw new Error("Unable to load coaches.");
  const mine = coaches.filter((coach) => coach.is_mine);
  const others = coaches.filter((coach) => !coach.is_mine);

  return (
    <section aria-labelledby="coach-heading" className="mt-8 rounded-2xl border border-line bg-surface p-6" id="coach">
      <h2 className="text-xl font-semibold" id="coach-heading">Your coach</h2>
      <p className="mt-2 text-sm text-muted">
        Only a coach you choose can see your name, email, race goals and the training they plan for you.
      </p>
      {result && feedback[result] ? (
        <p className={`mt-4 rounded-xl px-4 py-3 text-sm ${result === "failed" ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent"}`} role="status">
          {feedback[result]}
        </p>
      ) : null}

      {mine.length === 0 ? <p className="mt-4 text-sm">No coach yet. You can train with a self-serve plan without one.</p> : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {mine.map((coach) => (
            <li className="py-3" key={coach.coach_id}>
              <details>
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                  <span className="font-semibold">{coach.full_name ?? "Coach"}</span>
                  <span className="text-sm font-semibold text-danger">Remove</span>
                </summary>
                <form action={removeCoach} className="mt-2 space-y-3">
                  <input name="coachId" type="hidden" value={coach.coach_id} />
                  <p className="text-sm text-muted">
                    They lose access right away, and sessions waiting for their review stay waiting. Your history stays, and you can end their plan yourself.
                  </p>
                  <button className="min-h-11 rounded-xl bg-danger px-4 text-sm font-semibold text-on-danger" type="submit">
                    Remove coach
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 ? (
        <form action={addCoach} className="mt-5 flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 text-sm font-medium">
            Add a coach
            <select className="mt-1 min-h-11 w-full rounded-xl border border-line-strong px-3" defaultValue="" name="coachId" required>
              <option disabled value="">Choose a coach</option>
              {others.map((coach) => <option key={coach.coach_id} value={coach.coach_id}>{coach.full_name ?? "Coach"}</option>)}
            </select>
          </label>
          <button className="min-h-11 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent" type="submit">Add coach</button>
        </form>
      ) : null}
    </section>
  );
}
