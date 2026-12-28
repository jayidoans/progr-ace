"use client";

import { useRef } from "react";

import { usePwaExperience } from "./pwa-experience";

export function InstallPrograceControl() {
  const experience = usePwaExperience();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = "install-prograce-title";

  if (!experience || experience.installAvailability === "none") return null;

  const openInstall = () => {
    if (experience.installAvailability === "ios") {
      dialogRef.current?.showModal();
      return;
    }
    void experience.install();
  };

  return (
    <section className="mt-8 rounded-2xl bg-surface p-6 border border-line">
      <h2 className="text-xl font-semibold text-ink">Install ProgrACE</h2>
      <p className="mt-2 text-sm text-muted">Add ProgrACE to your Home Screen or app launcher for quicker access.</p>
      <button className="mt-5 min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-accent hover:bg-accent-soft" onClick={openInstall} type="button">
        Install ProgrACE
      </button>

      <dialog aria-labelledby={titleId} className="w-[calc(100%-2rem)] max-w-lg rounded-xl p-0 shadow-xl backdrop:bg-black/40" ref={dialogRef}>
        <div className="space-y-5 p-5 sm:p-6">
          <h3 className="text-xl font-semibold text-ink" id={titleId}>Install ProgrACE</h3>
          <p className="text-sm leading-6 text-muted">To add ProgrACE to your Home Screen, open the Share menu and choose “Add to Home Screen.”</p>
          <div className="flex justify-end">
            <button className="min-h-11 rounded-xl border border-line-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-sunken" onClick={() => dialogRef.current?.close()} type="button">
              Close
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
