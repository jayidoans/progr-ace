"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { submitResearchSurvey } from "./actions";
import { RESEARCH_SURVEY_CODES, RESEARCH_SURVEY_SECTIONS } from "./domain";
import { initialSurveySubmitState } from "./submit-state";

const SCALE = [[1, "Sangat Tidak Setuju"], [2, "Tidak Setuju"], [3, "Netral"], [4, "Setuju"], [5, "Sangat Setuju"]] as const;

export function ResearchSurveyForm() {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [consent, setConsent] = useState(false);
  const [state, formAction, pending] = useActionState(submitResearchSurvey, initialSurveySubmitState);
  const answered = useMemo(() => RESEARCH_SURVEY_CODES.filter((code) => answers[code] !== undefined).length, [answers]);
  if (state.submitted) return <SurveyComplete />;

  return <form action={formAction} className="space-y-6">
    <div aria-label="Survey progress" className="sticky top-2 z-10 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold text-ink">Progress jawaban</span><span className="font-semibold text-accent">{answered} / 19</span></div>
      <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(answered / 19) * 100}%` }} /></div>
    </div>
    {RESEARCH_SURVEY_SECTIONS.map((section) => <section className="rounded-2xl bg-surface p-5 border border-line sm:p-6" key={section.id}>
      <h2 className="text-xl font-semibold text-ink">{section.title}</h2><p className="mt-2 text-sm leading-6 text-muted">{section.description}</p>
      <div className="mt-6 space-y-6">{section.questions.map(([code, statement]) => <fieldset className="border-t border-line pt-5" key={code}>
        <legend className="font-semibold leading-6 text-ink"><span className="mr-2 text-sm text-accent">{code}</span>{statement}</legend>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">{SCALE.map(([value, label]) => <label className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm ${answers[code] === value ? "border-accent bg-accent-soft text-ink" : "border-line text-ink hover:border-line-strong"}`} key={value}>
          <input checked={answers[code] === value} className="accent-accent" name={code} onChange={() => setAnswers((current) => ({ ...current, [code]: value }))} required type="radio" value={value} />
          <span><strong>{value}</strong><span className="sr-only"> — </span><span className="sm:hidden">{label}</span><span className="hidden sm:inline">{label}</span></span>
        </label>)}</div>
      </fieldset>)}</div>
    </section>)}
    <section className="rounded-2xl border border-line-strong bg-accent-soft p-5 sm:p-6"><h2 className="text-lg font-semibold text-ink">Persetujuan partisipasi</h2><p className="mt-2 text-sm leading-6 text-ink">Jawaban terhubung dengan akun Anda hanya untuk mencegah pengiriman ganda. Ekspor penelitian menggunakan identifier pseudonim, bukan nama atau email.</p>
      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm font-medium leading-6 text-ink"><input checked={consent} className="mt-1 size-4 accent-accent" name="consent" onChange={(event) => setConsent(event.target.checked)} type="checkbox" value="yes" />Saya memahami bahwa jawaban survei ini akan digunakan untuk kepentingan penelitian dan publikasi ilmiah dalam bentuk data agregat atau anonim. Saya bersedia berpartisipasi secara sukarela dalam penelitian ini.</label>
    </section>
    {state.error ? <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger" role="alert">{state.error}</p> : null}
    <button className="min-h-12 rounded-xl bg-accent px-6 py-3 font-semibold text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60" disabled={pending || answered !== 19 || !consent} type="submit">{pending ? "Menyimpan jawaban…" : "Kirim survei"}</button>
  </form>;
}

function SurveyComplete() {
  const router = useRouter();

  useEffect(() => {
    const redirectTimer = window.setTimeout(() => router.replace("/dashboard"), 2000);
    return () => window.clearTimeout(redirectTimer);
  }, [router]);

  return <section className="rounded-2xl bg-surface p-8 text-center border border-line"><h1 className="text-2xl font-semibold text-ink tracking-tight">Terima Kasih atas Partisipasi Anda!</h1><p className="mx-auto mt-4 max-w-xl leading-7 text-muted">Jawaban survei Anda telah berhasil disimpan.<br /><br />Terima kasih telah meluangkan waktu untuk membantu evaluasi dan pengembangan aplikasi ProgrACE. Masukan Anda sangat berarti bagi penelitian ini dan pengembangan aplikasi di masa mendatang.</p><p aria-live="polite" className="mt-4 text-sm text-muted">Anda akan kembali ke Dashboard secara otomatis.</p><Link className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-accent px-5 font-semibold text-on-accent hover:opacity-90" href="/dashboard" replace>Kembali ke Dashboard</Link></section>;
}
