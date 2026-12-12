import type {
  CachedElectionCandidate,
  CachedElectionDetails,
  PositionItem,
} from "@/server/types/election.types";
import { OverviewHeader } from "./overview-header";
import { OverviewPreviews } from "./overview-previews";
import { OverviewStats } from "./overview-stats";

interface OverviewClientProps {
  electionId: string;
  election: CachedElectionDetails;
  positions: PositionItem[];
  candidates: CachedElectionCandidate[];
}

export function OverviewClient({
  electionId,
  election,
  positions,
  candidates,
}: OverviewClientProps) {
  const basePath = `/dashboard/elections/${encodeURIComponent(electionId)}`;

  return (
    <div className="space-y-8 text-left">
      <OverviewHeader basePath={basePath} election={election} />
      <OverviewStats
        basePath={basePath}
        totalPositions={positions.length}
        totalCandidates={candidates.length}
      />
      <OverviewPreviews
        basePath={basePath}
        candidates={candidates}
        positions={positions}
      />
    </div>
  );
}
