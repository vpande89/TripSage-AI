/**
 * @fileoverview Dashboard Page - Quick actions and recent activity.
 */

import { Suspense } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AskPlatformCard } from "@/features/dashboard/components/ask-platform-card";
import { QuickActionsCompact } from "@/features/dashboard/components/quick-actions";
import { RecentGenerations } from "@/features/dashboard/components/recent-generations";

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>

      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-6 w-40 mb-4" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome to TripSage AI. Plan your next adventure with our intelligent travel
          assistant.
        </p>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

function DashboardContent() {
  return (
    <>
      <QuickActionsCompact />

      <AskPlatformCard />

      <Suspense
        fallback={
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        }
      >
        <RecentGenerations limit={15} />
      </Suspense>
    </>
  );
}
