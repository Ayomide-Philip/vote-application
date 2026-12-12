import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import { CandidateRequestsClient } from "@/components/election-detail/candidates/candidate-requests-client";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";
import pool from "@/server/config/db";
import { GET_PENDING_CANDIDATE_APPLICATIONS_QUERY } from "@/server/query/candidate";
import type { CachedElectionCandidate } from "@/server/types/election.types";

interface CandidateRequestsPageProps {
  params: Promise<{ electionId: string }>;
}

async function CandidateRequestsContent({
  params,
}: CandidateRequestsPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId).trim();
  const [roleAndStatus, election] = await Promise.all([
    getCachedUserElectionRoleAndStatus(decodedId, session.user.id),
    getCachedElection(decodedId, session.user.id),
  ]);

  if (!election || !roleAndStatus?.role) {
    return <ElectionNotFound />;
  }

  if (roleAndStatus.role !== "admin") {
    redirect(
      `/dashboard/elections/${encodeURIComponent(decodedId)}/candidates`,
    );
  }

  const [applicationsResult, reviewWindowResult] = await Promise.all([
    pool.query(GET_PENDING_CANDIDATE_APPLICATIONS_QUERY, [decodedId]),
    pool.query<{ can_review: boolean }>(
      "SELECT CURRENT_TIMESTAMP < $1::timestamptz AS can_review",
      [election.start_time],
    ),
  ]);
  const { rows } = applicationsResult;
  const applications: CachedElectionCandidate[] = rows.map((row) => ({
    ...row,
    created_at: new Date(row.created_at).toISOString(),
  }));

  return (
    <CandidateRequestsClient
      electionId={decodedId}
      initialApplications={applications}
      canReview={reviewWindowResult.rows[0].can_review}
    />
  );
}

export default function CandidateRequestsPage({
  params,
}: CandidateRequestsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-48 animate-pulse border border-border bg-card" />
      }
    >
      <CandidateRequestsContent params={params} />
    </Suspense>
  );
}
