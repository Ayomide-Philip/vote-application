import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound, PositionsClient } from "@/components/election-detail";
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
  const positions = await getCachedPositions(decodedId, session.user.id);

  if (positions === null) {
    return <ElectionNotFound />;
  }

  return (
    <PositionsClient
      electionId={decodedId}
      initialPositions={positions as PositionItem[]}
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
