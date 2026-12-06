import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { CandidatesClient } from "@/components/election-detail";
import { getCachedElectionCandidates } from "@/server/cache/candidates";
import { getCachedElection } from "@/server/cache/election";
import { getCachedPositions } from "@/server/cache/position";
import { getCachedVoters } from "@/server/cache/voters";
import type { PositionItem } from "@/server/types/election.types";

export const instant = false;

interface CandidatesPageProps {
  params: Promise<{
    electionId: string;
  }>;
}

async function CandidatesContent({ params }: CandidatesPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId).trim();
  const [candidates, positions, voters, election] = await Promise.all([
    getCachedElectionCandidates(decodedId, session.user.id),
    getCachedPositions(decodedId, session.user.id),
    getCachedVoters(decodedId, session.user.id),
    getCachedElection(decodedId, session.user.id),
  ]);

  if (!election) {
    return (
      <div className="border border-border bg-card p-8 text-center text-xs font-sans text-muted-foreground">
        Unable to load election candidates.
      </div>
    );
  }

  return (
    <CandidatesClient
      electionId={decodedId}
      initialCandidates={candidates ?? []}
      positions={(positions ?? []) as PositionItem[]}
      voters={voters ?? []}
      startTime={election.start_time}
      endTime={election.end_time}
    />
  );
}

export default function ElectionCandidatesPage({
  params,
}: CandidatesPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-card border border-border/60 animate-pulse" />
      }
    >
      <CandidatesContent params={params} />
    </Suspense>
  );
}
