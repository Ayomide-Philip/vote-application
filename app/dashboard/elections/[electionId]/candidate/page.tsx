import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import { getCachedUserElectionRoleAndStatus } from "@/server/cache/election";
import pool from "@/server/config/db";
import { GET_USER_ELECTION_CANDIDACY_QUERY } from "@/server/query/candidate";
import type { CandidateStatus } from "@/server/types/election.types";

interface MyCandidacyPageProps {
  params: Promise<{ electionId: string }>;
}

interface MyCandidacy {
  id: string;
  election_id: string;
  election_title: string;
  position_title: string;
  status: CandidateStatus;
  department: string;
  manifesto: string;
  created_at: Date | string;
  start_time: Date | string;
  end_time: Date | string;
}

const STATUS_STYLES: Record<CandidateStatus, string> = {
  pending: "border-brand/30 bg-brand/10 text-brand",
  approved:
    "border-status-confirmed/30 bg-status-confirmed/10 text-status-confirmed",
  rejected:
    "border-status-rejected/30 bg-status-rejected/10 text-status-rejected",
};

const STATUS_LABELS: Record<CandidateStatus, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

async function MyCandidacyContent({ params }: MyCandidacyPageProps) {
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

  const { rows } = await pool.query<MyCandidacy>(
    GET_USER_ELECTION_CANDIDACY_QUERY,
    [decodedId, session.user.id],
  );
  const candidacy = rows[0];
  const candidatesHref = `/dashboard/elections/${encodeURIComponent(decodedId)}/candidates`;

  return (
    <div className="space-y-8 text-left">
      <header className="border-b-2 border-border pb-5">
        <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
          Candidate Profile
        </h1>
        <p className="mt-1 text-xs sm:text-sm font-sans text-muted-foreground">
          Your application status and election details.
        </p>
      </header>

      {!candidacy ? (
        <div className="border border-border bg-card p-6 sm:p-8">
          <h2 className="font-heading text-lg font-medium text-foreground">
            No application for this election
          </h2>
          <p className="mt-2 max-w-xl text-sm font-sans text-muted-foreground">
            Check the Candidates page for positions currently accepting
            applications.
          </p>
          <Link
            href={candidatesHref}
            className="btn btn-primary mt-5 inline-flex h-10 items-center justify-center px-4 text-xs font-bold tracking-wider"
          >
            View candidates
          </Link>
        </div>
      ) : (
        <article className="border border-border bg-card">
          <header className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <h2 className="font-heading text-xl font-medium text-foreground">
                {candidacy.position_title}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {candidacy.election_title}
              </p>
            </div>
            <span
              className={`inline-flex w-fit border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider ${STATUS_STYLES[candidacy.status]}`}
            >
              {STATUS_LABELS[candidacy.status]}
            </span>
          </header>

          <dl className="grid grid-cols-1 bg-border text-xs sm:grid-cols-3">
            <div>
              <dt className="bg-card px-5 pt-4 text-muted-foreground sm:px-6">
                Applied
              </dt>
              <dd className="bg-card px-5 pb-4 pt-1 text-foreground sm:px-6">
                {formatDate(candidacy.created_at)}
              </dd>
            </div>
            <div>
              <dt className="bg-card px-5 pt-4 text-muted-foreground sm:px-6">
                Election starts
              </dt>
              <dd className="bg-card px-5 pb-4 pt-1 text-foreground sm:px-6">
                {formatDate(candidacy.start_time)}
              </dd>
            </div>
            <div>
              <dt className="bg-card px-5 pt-4 text-muted-foreground sm:px-6">
                Election ends
              </dt>
              <dd className="bg-card px-5 pb-4 pt-1 text-foreground sm:px-6">
                {formatDate(candidacy.end_time)}
              </dd>
            </div>
          </dl>

          <div className="grid border-t border-border sm:grid-cols-[minmax(10rem,0.35fr)_minmax(0,1fr)]">
            <section className="border-b border-border p-5 sm:border-b-0 sm:border-r sm:p-6">
              <h3 className="text-xs font-medium text-muted-foreground">
                Department
              </h3>
              <p className="mt-1 text-sm text-foreground">
                {candidacy.department}
              </p>
            </section>
            <section className="p-5 sm:p-6">
              <h3 className="text-xs font-medium text-muted-foreground">
                Manifesto
              </h3>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                {candidacy.manifesto}
              </p>
            </section>
          </div>

          <footer className="flex justify-end border-t border-border p-4 sm:px-6">
            <Link
              href={candidatesHref}
              className="btn btn-secondary inline-flex h-9 items-center justify-center px-3 text-xs"
            >
              View election candidates
            </Link>
          </footer>
        </article>
      )}
    </div>
  );
}

export default function MyCandidacyPage({ params }: MyCandidacyPageProps) {
  return (
    <Suspense
      fallback={<div className="h-48 animate-pulse border border-border bg-card" />}
    >
      <MyCandidacyContent params={params} />
    </Suspense>
  );
}
