import { DotLoader } from "@/src/features/ui/kit";

function SkeletonBar({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`loading-shimmer rounded-xl ${className}`} />;
}

function LoadingContent({ embedded = false }: { embedded?: boolean }) {
  return (
    <div className={embedded ? "pb-4" : "mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10"}>
      <div className="mb-5"><DotLoader /></div>
      <div className="space-y-3" aria-hidden="true">
        <SkeletonBar className="h-3 w-24" />
        <SkeletonBar className="h-8 w-48 max-w-full sm:w-72" />
        <SkeletonBar className="h-4 w-64 max-w-[80%]" />
      </div>
      <div className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-7" aria-hidden="true">
        <div className="space-y-4">
          <SkeletonBar className="h-5 w-36" />
          <SkeletonBar className="h-4 w-full max-w-xl" />
          <SkeletonBar className="h-4 w-4/5 max-w-lg" />
          <SkeletonBar className="h-24 w-full" />
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2" aria-hidden="true">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <SkeletonBar className="h-5 w-32" />
          <SkeletonBar className="mt-5 h-14 w-full" />
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <SkeletonBar className="h-5 w-40" />
          <SkeletonBar className="mt-5 h-14 w-full" />
        </div>
      </div>
    </div>
  );
}

export function PageLoadingSkeleton({ fullScreen = false }: { fullScreen?: boolean }) {
  const content = <LoadingContent embedded={!fullScreen} />;
  if (!fullScreen) {
    return <section role="status" aria-label="Loading page" aria-busy="true">{content}</section>;
  }

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink" role="status" aria-label="Loading page" aria-busy="true">
      <header className="border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:min-h-20 sm:px-6">
          <span className="text-lg font-semibold text-accent">ProgrACE</span>
          <div className="flex gap-2" aria-hidden="true">
            <SkeletonBar className="h-9 w-9" />
            <SkeletonBar className="h-9 w-9" />
          </div>
        </div>
      </header>
      {content}
    </div>
  );
}
