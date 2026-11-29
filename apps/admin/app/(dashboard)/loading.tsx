import { DashboardSkeleton } from '@repo/ui/skeleton';

export default function AdminDashboardLoading() {
  return (
    <div className="p-2">
      <DashboardSkeleton />
    </div>
  );
}
