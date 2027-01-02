import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import { AddCandidateForm } from "@/components/election-detail/candidates/add-candidate-form";
import pool from "@/server/config/db";
import { getCachedElectionCandidates } from "@/server/cache/candidates";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";
import { getCachedPositions } from "@/server/cache/position";
import { getCachedVoters } from "@/server/cache/voters";
import type { PositionItem } from "@/server/types/election.types";

interface AddCandidatePageProps {
  params: Promise<{ electionId: string }>;
}

async function AddCandidateContent({ params }: AddCandidatePageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId).trim();
  const [roleAndStatus, election, candidates, positions, voters] =
    await Promise.all([
      getCachedUserElectionRoleAndStatus(decodedId, session.user.id),
      getCachedElection(decodedId, session.user.id),
      getCachedElectionCandidates(decodedId, session.user.id),
      getCachedPositions(decodedId, session.user.id),
      getCachedVoters(decodedId, session.user.id),
    ]);

  if (!election || !roleAndStatus?.role) return <ElectionNotFound />;
  if (roleAndStatus.role !== "admin") {
    redirect(
      `/dashboard/elections/${encodeURIComponent(decodedId)}/candidates`,
    );
  }

  const { rows } = await pool.query<{ now: Date }>(
    "SELECT CURRENT_TIMESTAMP AS now",
  );
  const now = new Date(rows[0].now).getTime();
  if (now >= new Date(election.start_time).getTime()) {
    redirect(
      `/dashboard/elections/${encodeURIComponent(decodedId)}/candidates`,
    );
  }

  const candidateUserIds = new Set((candidates ?? []).map((c) => c.user_id));
  const eligibleVoters = (voters ?? []).filter(
    (v) => v.status === "approved" && !candidateUserIds.has(v.user_id),
  );

  return (
    <AddCandidateForm
      electionId={decodedId}
      positions={(positions ?? []) as PositionItem[]}
      eligibleVoters={eligibleVoters}
    />
  );
}

export default function AddCandidatePage({ params }: AddCandidatePageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-card border border-border/60 animate-pulse" />
      }
    >
      <AddCandidateContent params={params} />
    </Suspense>
  );
}
