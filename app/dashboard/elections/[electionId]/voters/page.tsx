import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound, VotersClient } from "@/components/election-detail";
import { getCachedVoters } from "@/server/cache/voters";
import { getCachedUserElectionRoleAndStatus } from "@/server/cache/election";

export const instant = false;

interface VotersPageProps {
  params: Promise<{
    electionId: string;
  }>;
}

async function VotersContent({ params }: VotersPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId).trim();
  const voters = await getCachedVoters(decodedId, session.user.id);
  const roleandstatus = await getCachedUserElectionRoleAndStatus(
    decodedId,
    session.user.id,
  );

  if (roleandstatus?.role !== "admin")
    return redirect(`/dashboard/elections/${decodedId}`);

  if (voters === null) {
    return <ElectionNotFound />;
  }

  return <VotersClient electionId={decodedId} initialVoters={voters} />;
}

export default function ElectionVotersPage({ params }: VotersPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-48 bg-card border border-border/60 animate-pulse" />
      }
    >
      <VotersContent params={params} />
    </Suspense>
  );
}
