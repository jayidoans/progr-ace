"use client";
import Image from "next/image";
import Link from "next/link";

export default function Program() {
  return (
    <div className="min-h-screen flex flex-col font-[family-name:var(--font-geist-sans)]">
      <nav className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link className="flex items-center gap-2 text-sm font-semibold text-accent" href="/">
            <Image alt="" className="h-8 w-auto" height={32} src="/logo.png" width={32} />
            ProgrACE
          </Link>
          <Link className="inline-flex min-h-11 items-center text-sm font-semibold" href="/login">Sign in</Link>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-4xl flex-grow px-4 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Training Program</h1>
        <p className="mt-3 font-serif text-xl text-muted">Training program details and schedules will be displayed here.</p>
      </main>

      <footer className="border-t border-line py-4 text-center text-xs text-muted">© JayIdoanS @ 2025 - RIOT Bandung</footer>
    </div>
  );
}
