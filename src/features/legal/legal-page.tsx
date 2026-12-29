import Link from "next/link";
import type { ReactNode } from "react";

export function supportEmail() {
  return process.env.SUPPORT_CONTACT_EMAIL?.trim() || null;
}

export function Contact() {
  const email = supportEmail();
  return email
    ? <a className="font-semibold text-accent underline" href={`mailto:${email}`}>{email}</a>
    : <span>the ProgrACE administrator who gave you access</span>;
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link className="text-sm font-semibold text-accent" href="/">← ProgrACE</Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-8 space-y-4 text-sm leading-6 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}
