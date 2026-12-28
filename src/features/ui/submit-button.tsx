"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Submit button that stays put and says what is happening while the action runs. */
export function SubmitButton({ children, className, pendingLabel }: {
  children: ReactNode;
  className: string;
  pendingLabel: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button aria-busy={pending} className={className} disabled={pending} type="submit">
      {pending ? pendingLabel : children}
    </button>
  );
}
