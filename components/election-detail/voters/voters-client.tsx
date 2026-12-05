"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import type {
  CachedElectionVoter,
  VoterMember,
} from "@/server/types/election.types";
import { useElectionRole } from "../election-context";
import { VoterApprovalsPanel } from "./voter-approvals-panel";

interface VotersClientProps {
  electionId: string;
  initialVoters: CachedElectionVoter[];
}

function mapToVoterMembers(rows: CachedElectionVoter[]): VoterMember[] {
  return rows.map((row) => ({
    id: row.voter_id,
    name: row.username,
    email: row.user_email,
    status: row.status,
    joinedAt: row.joined_at,
  }));
}

export function VotersClient({ electionId, initialVoters }: VotersClientProps) {
  const router = useRouter();
  const { role } = useElectionRole();
  const isAdmin = role === "admin";
  const [voters, setVoters] = useState<VoterMember[]>(() =>
    mapToVoterMembers(initialVoters),
  );
  const [updatingAction, setUpdatingAction] = useState<{
    id: string;
    status: "approved" | "rejected";
  } | null>(null);

  const pendingCount = voters.filter((v) => v.status === "pending").length;

  const handleUpdateStatus = async (
    voterId: string,
    status: "approved" | "rejected",
  ) => {
    if (updatingAction) return;
    setUpdatingAction({ id: voterId, status });

    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/voters/${encodeURIComponent(voterId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(json.error || "Unable to update voter status.");
        return;
      }

      setVoters((prev) =>
        prev.map((v) => (v.id === voterId ? { ...v, status } : v)),
      );
      gooeyToast.success(json.message || `Voter ${status}.`);
      router.refresh();
    } catch {
      gooeyToast.error("Network error while updating voter status.");
    } finally {
      setUpdatingAction(null);
    }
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
        updatingAction={updatingAction}
        readOnly={!isAdmin}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
}
