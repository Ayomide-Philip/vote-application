import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import { ElectionSettingsClient } from "@/components/election-detail/settings/election-settings-client";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";
import pool from "@/server/config/db";

interface SettingsPageProps {
  params: Promise<{
    electionId: string;
  }>;
}

async function SettingsContent({ params }: SettingsPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const decodedId = decodeURIComponent(electionId).trim();
  const [roleAndStatus, election] = await Promise.all([
    getCachedUserElectionRoleAndStatus(decodedId, session.user.id),
    getCachedElection(decodedId, session.user.id),
  ]);

  if (!roleAndStatus?.role || !election) {
    return <ElectionNotFound />;
  }

  const { rows } = await pool.query<{ now: Date }>(
    "SELECT CURRENT_TIMESTAMP AS now",
  );
  const currentTime = new Date(rows[0].now).getTime();
  const startTime = new Date(election.start_time).getTime();
  const endTime = new Date(election.end_time).getTime();
  const phase =
    currentTime < startTime
      ? "Upcoming"
      : currentTime > endTime
        ? "Concluded"
        : "Active";

  return (
    <ElectionSettingsClient
      election={election}
      role={roleAndStatus.role}
      membershipStatus={roleAndStatus.status}
      phase={phase}
      canEdit={roleAndStatus.role === "admin" && currentTime < startTime}
    />
  );
}

export default function ElectionSettingsPage({ params }: SettingsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-20 animate-pulse border border-border bg-card" />
          {[0, 1, 2].map((section) => (
            <div
              key={section}
              className="h-48 animate-pulse border border-border bg-card"
            />
          ))}
        </div>
      }
    >
      <SettingsContent params={params} />
    </Suspense>
  );
}
