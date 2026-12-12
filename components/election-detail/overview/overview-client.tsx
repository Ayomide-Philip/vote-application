import type { CachedElectionDetails } from "@/server/types/election.types";
import { OverviewHeader } from "./overview-header";
import { OverviewPreviews } from "./overview-previews";
import { OverviewStats } from "./overview-stats";

interface OverviewClientProps {
  electionId: string;
  election: CachedElectionDetails;
  totalPositions: number;
  totalCandidates: number;
}

export function OverviewClient({
  electionId,
  election,
  totalPositions,
  totalCandidates,
}: OverviewClientProps) {
  const basePath = `/dashboard/elections/${encodeURIComponent(electionId)}`;

  return (
    <div className="space-y-8 text-left">
      <OverviewHeader basePath={basePath} election={election} />
      <OverviewStats
        basePath={basePath}
        totalPositions={totalPositions}
        totalCandidates={totalCandidates}
      />
      <OverviewPreviews basePath={basePath} />
    </div>
  );
}
