import { CardGridSkeleton } from '@repo/ui/skeleton';

export default function EventsLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="h-8 w-56 animate-pulse rounded-xl bg-slate-200" />
      <CardGridSkeleton count={6} />
    </div>
  );
}
