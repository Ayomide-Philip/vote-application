"use client";

import type {
  CachedElectionDetails,
  CachedUserElectionRoleAndStatus,
  ElectionStatus,
} from "@/server/types/election.types";
import { useElectionRole } from "../election-context";
import { OverviewHeader } from "./overview-header";
import { OverviewInfoStrip } from "./overview-info-strip";
import { OverviewPreviews } from "./overview-previews";
import { OverviewStats } from "./overview-stats";

interface OverviewClientProps {
  electionId: string;
  election: CachedElectionDetails;
  voterStatus: CachedUserElectionRoleAndStatus["status"];
  status: ElectionStatus;
}

export function OverviewClient({
  electionId,
  election,
  voterStatus,
  status,
}: OverviewClientProps) {
  const { role } = useElectionRole();
  const isAdmin = role === "admin";
  const basePath = `/dashboard/elections/${encodeURIComponent(electionId)}`;

  return (
    <div className="space-y-8 text-left">
      <OverviewHeader basePath={basePath} election={election} status={status} />
      <OverviewStats basePath={basePath} />
      <OverviewInfoStrip
        election={election}
        isAdmin={isAdmin}
        voterStatus={voterStatus}
      />
      <OverviewPreviews basePath={basePath} />
    </div>
  );
}
