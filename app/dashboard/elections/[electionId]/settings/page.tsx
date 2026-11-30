import { Suspense } from "react";
import { auth } from "@/auth";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";

interface SettingsPageProps {
  params: Promise<{
    electionId: string;
  }>;
}

function formatDateRange(startIso: string, endIso: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${fmt.format(new Date(startIso))} — ${fmt.format(new Date(endIso))}`;
}

async function SettingsContent({ params }: SettingsPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  const decodedId = decodeURIComponent(electionId);
  const [roleAndStatus, election] = session?.user?.id
    ? await Promise.all([
        getCachedUserElectionRoleAndStatus(decodedId.trim(), session.user.id),
        getCachedElection(decodedId.trim(), session.user.id),
      ])
    : [null, null];

  if (roleAndStatus?.role !== "admin" || !election) {
    return (
      <div className="border border-border bg-card p-8 text-center text-xs font-sans text-muted-foreground">
        Only election administrators can manage election settings.
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      <div className="pb-4 border-b-2 border-border">
        <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground font-sans mt-1">
          Ballot configuration and eligibility access rules.
        </p>
      </div>

      <div className="border border-border bg-card text-xs font-sans">
        <div className="px-5 py-3.5 border-b border-border bg-muted/20">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-foreground">
            Configuration &amp; Access Rules
          </h2>
        </div>
        <div className="divide-y divide-border/60">
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-muted-foreground">Election ID</span>
            <span className="font-mono text-foreground break-all">
              {decodedId}
            </span>
          </div>
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-muted-foreground">Visibility</span>
            <span className="text-foreground capitalize">
              {election.election_type}
            </span>
          </div>
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-muted-foreground">Domain Scope</span>
            <span className="font-mono text-foreground">
              {election.election_domain_label || "All verified accounts"}
            </span>
          </div>
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-muted-foreground">Schedule</span>
            <span className="text-foreground">
              {formatDateRange(election.start_time, election.end_time)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ElectionSettingsPage({ params }: SettingsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="h-48 bg-card border border-border/60 animate-pulse" />
      }
    >
      <SettingsContent params={params} />
    </Suspense>
  );
}
