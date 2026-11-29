"use client";

import type { CachedElectionDetails } from "@/server/types/election.types";
import { OverviewHeader } from "./overview-header";
import { OverviewPreviews } from "./overview-previews";
import { OverviewStats } from "./overview-stats";

interface OverviewClientProps {
  electionId: string;
  election: CachedElectionDetails;
}

export function OverviewClient({ electionId, election }: OverviewClientProps) {
  const basePath = `/dashboard/elections/${encodeURIComponent(electionId)}`;

  return (
    <div className="space-y-8 text-left">
      <OverviewHeader basePath={basePath} election={election} />
      <OverviewStats basePath={basePath} />
      <OverviewPreviews basePath={basePath} />
    </div>
  );
}
