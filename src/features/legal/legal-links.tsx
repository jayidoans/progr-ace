import Link from "next/link";

export function LegalLinks() {
  return (
    <p className="flex justify-center gap-4 text-xs text-muted">
      <Link className="underline" href="/privacy">Privacy</Link>
      <Link className="underline" href="/terms">Terms</Link>
    </p>
  );
}
