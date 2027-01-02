import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight01Icon, UserAdd01Icon } from "hugeicons-react";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import {
  getCachedElection,
  getCachedUserElectionRoleAndStatus,
} from "@/server/cache/election";
import pool from "@/server/config/db";
import {
  GET_OPEN_CANDIDATE_APPLICATION_POSITIONS_QUERY,
  GET_USER_ELECTION_CANDIDACY_QUERY,
} from "@/server/query/candidate";
import type { CandidateStatus } from "@/server/types/election.types";

interface MyCandidacyPageProps {
  params: Promise<{ electionId: string }>;
}

interface MyCandidacy {
  election_title: string;
  position_title: string;
  status: CandidateStatus;
  department: string;
  manifesto: string;
  created_at: Date | string;
  candidate_name: string;
  candidate_email: string;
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

  const [candidacyResult, openPositionsResult, election] = await Promise.all([
    pool.query<MyCandidacy>(GET_USER_ELECTION_CANDIDACY_QUERY, [
      decodedId,
      session.user.id,
    ]),
    pool.query<{ id: string; title: string }>(
      GET_OPEN_CANDIDATE_APPLICATION_POSITIONS_QUERY,
      [decodedId],
    ),
    getCachedElection(decodedId, session.user.id),
  ]);
  const candidacy = candidacyResult.rows[0];
  const openPositions = openPositionsResult.rows;
  const candidatesHref = `/dashboard/elections/${encodeURIComponent(decodedId)}/candidates`;
  const applyHref = `/dashboard/elections/${encodeURIComponent(decodedId)}/candidates/apply`;
  const isApprovedVoter = roleAndStatus.status === "approved";
  const canApply = isApprovedVoter && openPositions.length > 0;

  const membershipLabel =
    roleAndStatus.status === "approved"
      ? "Approved voter"
      : roleAndStatus.status === "pending"
        ? "Pending approval"
        : roleAndStatus.status === "rejected"
          ? "Rejected"
          : "Not a member";

  return (
    <div className="space-y-8 text-left">
      {candidacy && (
        <header className="border-b-2 border-border pb-5">
          <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
            Candidate Profile
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-sans text-muted-foreground">
            Your application status and election details.
          </p>
        </header>
      )}

      {!candidacy ? (
        <div className="w-full max-w-xl mx-auto min-h-[calc(100dvh-6rem)] lg:min-h-[calc(100dvh-8rem)] flex items-center justify-center py-4">
          <div className="w-full bg-card border-2 border-border p-6 sm:p-8">
            <div className="mb-6 pb-5 border-b-2 border-dashed border-border text-center">
              <div className="mx-auto w-11 h-11 flex items-center justify-center border border-brand/30 bg-brand/10 text-brand">
                <UserAdd01Icon size={20} />
              </div>
              <h2 className="mt-4 text-xl sm:text-2xl font-heading font-medium tracking-tight text-foreground">
                No candidate application yet
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm font-sans text-muted-foreground leading-relaxed max-w-sm mx-auto">
                You haven&apos;t applied for a position in{" "}
                <span className="font-medium text-foreground">
                  {election?.election_title ?? "this election"}
                </span>
                .
              </p>
            </div>

            <dl className="divide-y divide-border/60 text-xs font-sans">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Membership</dt>
                <dd className="font-medium text-foreground">
                  {membershipLabel}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Open positions</dt>
                <dd className="font-medium text-foreground tabular-nums">
                  {openPositions.length}
                </dd>
              </div>
              {election && (
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground shrink-0">
                    Voting starts
                  </dt>
                  <dd className="text-right text-foreground tabular-nums">
                    {formatDate(election.start_time)}
                  </dd>
                </div>
              )}
            </dl>

            <ol className="mt-5 border border-border bg-muted/30 divide-y divide-border/60 text-xs font-sans text-left">
              <li className="flex items-start gap-3 px-3.5 py-3">
                <span className="font-mono font-semibold text-brand">01</span>
                <span className="text-muted-foreground">
                  Have an approved voter membership for this election.
                </span>
              </li>
              <li className="flex items-start gap-3 px-3.5 py-3">
                <span className="font-mono font-semibold text-brand">02</span>
                <span className="text-muted-foreground">
                  Choose a position currently accepting applications.
                </span>
              </li>
              <li className="flex items-start gap-3 px-3.5 py-3">
                <span className="font-mono font-semibold text-brand">03</span>
                <span className="text-muted-foreground">
                  Submit your department and manifesto for admin review.
                </span>
              </li>
            </ol>

            <div className="pt-5">
              {canApply ? (
                <Link
                  href={applyHref}
                  className="btn btn-primary group w-full h-12 text-xs font-bold tracking-wider flex items-center justify-center gap-2"
                >
                  <span>Apply for a position</span>
                  <ArrowRight01Icon size={16} className="btn-arrow-icon" />
                </Link>
              ) : (
                <p className="border border-border bg-muted/30 px-3.5 py-3 text-xs font-sans text-muted-foreground text-left">
                  {!isApprovedVoter
                    ? "Only approved voters can apply to be a candidate."
                    : "Candidate applications are currently closed for this election."}
                </p>
              )}
            </div>

            <div className="mt-6 pt-5 border-t border-border/60 text-center text-xs font-sans text-muted-foreground">
              <span>Want to see who&apos;s running? </span>
              <Link
                href={candidatesHref}
                className="text-brand font-medium hover:underline"
              >
                View candidates
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(17rem,0.65fr)]">
          <section className="border border-border bg-card">
            <header className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
              <div className="min-w-0">
                <h2 className="text-xl font-heading font-medium text-foreground sm:text-2xl">
                  {candidacy.candidate_name}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {candidacy.position_title} · {candidacy.election_title}
                </p>
              </div>
              <span
                className={`inline-flex w-fit shrink-0 border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider ${STATUS_STYLES[candidacy.status]}`}
              >
                {STATUS_LABELS[candidacy.status]}
              </span>
            </header>

            <dl className="grid border-t border-border sm:grid-cols-2">
              <div className="border-b border-border p-5 sm:border-r sm:p-6">
                <dt className="text-xs text-muted-foreground">Email</dt>
                <dd className="mt-1 break-all text-sm text-foreground">
                  {candidacy.candidate_email}
                </dd>
              </div>
              <div className="border-b border-border p-5 sm:p-6">
                <dt className="text-xs text-muted-foreground">Department</dt>
                <dd className="mt-1 text-sm text-foreground">
                  {candidacy.department}
                </dd>
              </div>
              <div className="p-5 sm:col-span-2 sm:p-6">
                <dt className="text-xs text-muted-foreground">
                  Application submitted
                </dt>
                <dd className="mt-1 text-sm text-foreground">
                  {formatDate(candidacy.created_at)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="border border-border bg-card p-5 sm:p-6">
            <h2 className="font-heading text-base font-medium text-foreground">
              Election schedule
            </h2>
            <dl className="mt-4 divide-y divide-border border-t border-border text-sm">
              <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-muted-foreground">Starts</dt>
                <dd className="text-foreground">
                  {formatDate(candidacy.start_time)}
                </dd>
              </div>
              <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-xs text-muted-foreground">Ends</dt>
                <dd className="text-foreground">
                  {formatDate(candidacy.end_time)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="border border-border bg-card p-5 sm:p-6 lg:col-span-2">
            <h2 className="font-heading text-base font-medium text-foreground">
              Manifesto
            </h2>
            <p className="mt-3 max-w-prose whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {candidacy.manifesto}
            </p>
          </section>
        </div>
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
