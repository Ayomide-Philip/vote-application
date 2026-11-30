import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  ElectionNotFound,
  PositionsClient,
} from "@/components/election-detail";
import { getCachedElection } from "@/server/cache/election";
import { getCachedPositions } from "@/server/cache/position";
import type { PositionItem } from "@/server/types/election.types";

export const instant = false;

interface PositionsPageProps {
  params: Promise<{
    electionId: string;
  }>;
}

async function PositionsContent({ params }: PositionsPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId).trim();
  const [positions, election] = await Promise.all([
    getCachedPositions(decodedId, session.user.id),
    getCachedElection(decodedId, session.user.id),
  ]);

  if (positions === null || !election) {
    return <ElectionNotFound />;
  }

  return (
    <PositionsClient
      electionId={decodedId}
      initialPositions={positions as PositionItem[]}
      startTime={election.start_time}
      endTime={election.end_time}
    />
  );
}

export default function ElectionPositionsPage({ params }: PositionsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-48 bg-card border border-border/60 animate-pulse" />
      }
    >
      <PositionsContent params={params} />
    </Suspense>
  );
}
