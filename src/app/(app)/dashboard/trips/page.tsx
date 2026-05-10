/**
 * @fileoverview Trips route (RSC shell) with recent activity and TanStack Query prefetch + hydration.
 */

import { getOptionalUser } from "@/lib/auth/server";
import { keys } from "@/lib/keys";
import { HydrationBoundary } from "@/lib/query/hydration-boundary";
import { prefetchDehydratedState } from "@/lib/query/prefetch";
import { listTripsForUser } from "@/server/queries/trips";
import { RecentGenerations } from "@/features/dashboard/components/recent-generations";
import TripsClient from "./trips-client";

const ANONYMOUS_USER_ID = "anonymous-demo-user";

export default async function TripsPage() {
  const { supabase, user } = await getOptionalUser();
  const userId = user?.id ?? ANONYMOUS_USER_ID;

  const state = await prefetchDehydratedState(async (queryClient) => {
    try {
      await queryClient.prefetchQuery({
        queryFn: () => listTripsForUser(supabase, { currentUserId: userId }),
        queryKey: keys.trips.list(userId),
      });
    } catch {
      await queryClient.prefetchQuery({
        queryFn: () => [] as Awaited<ReturnType<typeof listTripsForUser>>,
        queryKey: keys.trips.list(userId),
      });
    }
  });

  return (
    <div className="space-y-8">
      <section aria-labelledby="recent-activity-heading">
        <h2 id="recent-activity-heading" className="text-xl font-semibold mb-4">
          Recent activity
        </h2>
        <RecentGenerations limit={20} />
      </section>
      <section aria-labelledby="my-trips-heading">
        <h2 id="my-trips-heading" className="sr-only">
          My Trips
        </h2>
        <HydrationBoundary state={state}>
          <TripsClient userId={userId} />
        </HydrationBoundary>
      </section>
    </div>
  );
}
