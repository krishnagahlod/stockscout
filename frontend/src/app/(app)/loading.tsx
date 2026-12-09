import { Skeleton } from "@/components/ui/skeleton";

// Shown at once on every in-app navigation while the server page loads (most take 1 to 5 seconds).
export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <Skeleton className="h-8 w-56 rounded-xl bg-slate-200/70" />
        <Skeleton className="h-5 w-full max-w-lg rounded-lg bg-slate-200/60" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-3xl bg-white/70" />)}
      </div>
      <Skeleton className="h-72 rounded-3xl bg-white/70" />
    </div>
  );
}
