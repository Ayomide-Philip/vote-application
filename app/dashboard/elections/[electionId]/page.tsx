import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound, OverviewClient } from "@/components/election-detail";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";

export const instant = false;

interface OverviewPageProps {
  params: Promise<{
    electionId: string;
  }>;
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

  return <OverviewClient electionId={decodedId} election={election} />;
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
