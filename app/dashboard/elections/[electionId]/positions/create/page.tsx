import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import { CreatePositionForm } from "@/components/election-detail/positions/create-position-form";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";
import { getCachedPositions } from "@/server/cache/position";

interface CreatePositionPageProps {
  params: Promise<{
    electionId: string;
  }>;
}

async function CreatePositionContent({ params }: CreatePositionPageProps) {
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
    redirect(`/dashboard/elections/${encodeURIComponent(decodedId)}/positions`);
  }

  const positions = await getCachedPositions(decodedId, session.user.id);
  if (positions === null) {
    return <ElectionNotFound />;
  }

  return (
    <CreatePositionForm
      electionId={decodedId}
      electionStartTime={election.start_time}
      existingTitles={positions.map((position) => position.title)}
    />
  );
}

export default function CreatePositionPage({
  params,
}: CreatePositionPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-64 bg-card border border-border/60 animate-pulse" />
      }
    >
      <CreatePositionContent params={params} />
    </Suspense>
  );
}
