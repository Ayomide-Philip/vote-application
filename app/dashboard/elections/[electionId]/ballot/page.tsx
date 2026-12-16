import { Suspense } from "react";
import { BallotClient } from "@/components/election-detail/ballot/ballot-client";

export const instant = false;

interface ElectionBallotPageProps {
  params: Promise<{ electionId: string }>;
}

async function ElectionBallotContent({ params }: ElectionBallotPageProps) {
  const { electionId } = await params;

  return <BallotClient electionId={decodeURIComponent(electionId).trim()} />;
}

export default function ElectionBallotPage({
  params,
}: ElectionBallotPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-20 animate-pulse border border-border bg-card" />
          <div className="h-64 animate-pulse border border-border bg-card" />
        </div>
      }
    >
      <ElectionBallotContent params={params} />
    </Suspense>
  );
}
