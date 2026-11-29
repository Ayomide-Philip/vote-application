import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound, OverviewClient } from "@/components/election-detail";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";
import type { ElectionStatus } from "@/server/types/election.types";

interface OverviewPageProps {
  params: Promise<{
    electionId: string;
  }>;
}

function getElectionStatus(startTime: string, endTime: string): ElectionStatus {
  const now = Date.now();
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  if (now < start) return "Upcoming";
  if (now > end) return "Concluded";
  return "Active";
}

async function OverviewContent({ params }: OverviewPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId);
  const [election, roleAndStatus] = await Promise.all([
    getCachedElection(decodedId.trim()),
    getCachedUserElectionRoleAndStatus(decodedId.trim(), session.user.id),
  ]);

  if (!election || !roleAndStatus?.role) {
    return <ElectionNotFound electionId={decodedId} />;
  }

  const status = getElectionStatus(election.start_time, election.end_time);

  return (
    <OverviewClient
      electionId={decodedId}
      election={election}
      voterStatus={roleAndStatus.status}
      status={status}
    />
  );
}

export default function ElectionOverviewPage({ params }: OverviewPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-card border border-border/60 animate-pulse" />
      }
    >
      <OverviewContent params={params} />
    </Suspense>
  );
}
