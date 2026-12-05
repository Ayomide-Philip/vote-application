"use client";

import { useState } from "react";
import { gooeyToast } from "goey-toast";
import type {
  CachedElectionVoter,
  VoterMember,
} from "@/server/types/election.types";
import { useElectionRole } from "../election-context";
import { VoterApprovalsPanel } from "./voter-approvals-panel";

interface VotersClientProps {
  initialVoters: CachedElectionVoter[];
}

function mapToVoterMembers(rows: CachedElectionVoter[]): VoterMember[] {
  return rows.map((row) => ({
    id: row.user_id,
    name: row.username,
    email: row.user_email,
    status: row.status,
    joinedAt: row.joined_at,
  }));
}

export function VotersClient({ initialVoters }: VotersClientProps) {
  const { role } = useElectionRole();
  const isAdmin = role === "admin";
  const [voters, setVoters] = useState<VoterMember[]>(() =>
    mapToVoterMembers(initialVoters),
  );

  const pendingCount = voters.filter((v) => v.status === "pending").length;

  const handleUpdateStatus = (
    voterId: string,
    status: "approved" | "rejected",
  ) => {
    setVoters((prev) =>
      prev.map((v) => (v.id === voterId ? { ...v, status } : v)),
    );
    gooeyToast.success(`Voter ${status}.`);
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
              Voters
            </h1>
            <span className="px-2.5 py-0.5 border border-border bg-card font-sans text-[11px] font-medium text-muted-foreground tabular-nums">
              {voters.length}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground font-sans">
            {isAdmin
              ? "Manage joined voters and review participation requests."
              : "Verified participants who have joined this election."}
          </p>
        </div>

        {isAdmin && pendingCount > 0 && (
          <span className="px-3 py-1.5 border border-brand/30 bg-brand/10 text-brand font-sans text-xs font-semibold w-fit">
            {pendingCount} pending approval
          </span>
        )}
      </div>

      <VoterApprovalsPanel
        voters={voters}
        readOnly={!isAdmin}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
}
