import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import { CandidateApplicationForm } from "@/components/election-detail/candidates/candidate-application-form";
import { getCachedUserElectionRoleAndStatus } from "@/server/cache/election";

interface CandidateApplyPageProps {
  params: Promise<{ electionId: string }>;
}

async function CandidateApplyContent({ params }: CandidateApplyPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId).trim();
  const roleAndStatus = await getCachedUserElectionRoleAndStatus(
    decodedId,
    session.user.id,
  );

  if (!roleAndStatus?.role) {
    return <ElectionNotFound />;
  }

  if (roleAndStatus.role === "admin") {
    redirect(`/dashboard/elections/${encodeURIComponent(decodedId)}/candidates`);
  }

  return <CandidateApplicationForm electionId={decodedId} />;
}

export default function CandidateApplyPage({
  params,
}: CandidateApplyPageProps) {
  return (
    <Suspense
      fallback={<div className="h-48 animate-pulse border border-border bg-card" />}
    >
      <CandidateApplyContent params={params} />
    </Suspense>
  );
}
