import { DashboardSkeleton } from '@repo/ui/skeleton';

export default function CoordinatorLoading() {
  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <DashboardSkeleton />
      </div>
    </div>
  );
}
