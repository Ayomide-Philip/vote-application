import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ElectionNotFound } from "@/components/election-detail";
import { ResultsCountdown } from "@/components/election-detail/results-countdown";
import { getCachedUserElectionRoleAndStatus } from "@/server/cache/election";
import pool from "@/server/config/db";
import { GET_ELECTION_RESULTS_QUERY } from "@/server/query/votes";

export const instant = false;

interface ElectionResultsPageProps {
  params: Promise<{ electionId: string }>;
}

interface ElectionRow {
  election_title: string;
  end_time: Date | string;
  current_time: Date | string;
  results_visibility: "REAL_TIME" | "POST_ELECTION";
}

interface ElectionResultRow {
  position_id: string;
  position_title: string;
  display_order: number;
  mode: "single" | "multiple";
  max_selections: number;
  candidate_id: string | null;
  candidate_name: string | null;
  department: string | null;
  vote_count: number;
  position_ballots: number;
}

interface ResultPosition {
  id: string;
  title: string;
  mode: "single" | "multiple";
  maxSelections: number;
  ballots: number;
  candidates: {
    id: string;
    name: string;
    department: string;
    votes: number;
  }[];
}

async function ElectionResultsContent({ params }: ElectionResultsPageProps) {
  const [{ electionId }, session] = await Promise.all([params, auth()]);
  if (!session?.user?.id) redirect("/login");

  const id = decodeURIComponent(electionId).trim();
  const roleAndStatus = await getCachedUserElectionRoleAndStatus(
    id,
    session.user.id,
  );
  if (!roleAndStatus?.role) return <ElectionNotFound />;

  const electionResult = await pool.query<ElectionRow>(
    `SELECT
       title AS election_title,
       end_time,
       results_visibility,
       clock_timestamp() AS current_time
     FROM elections
     WHERE id = $1`,
    [id],
  );
  if (electionResult.rowCount === 0) return <ElectionNotFound />;

  const election = electionResult.rows[0];
  const endTime = new Date(election.end_time);
  const now = new Date(election.current_time);
  const isAdmin = roleAndStatus.role === "admin";
  const isLive = now < endTime;

  if (isLive && !isAdmin && election.results_visibility !== "REAL_TIME") {
    return (
      <div className="space-y-6 text-left">
        <header className="border-b-2 border-border pb-5">
          <h1 className="text-2xl font-heading font-medium tracking-tight text-foreground sm:text-3xl">
            Election results
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Results will be available after voting ends.
          </p>
        </header>
        <ResultsCountdown endTime={endTime.toISOString()} />
      </div>
    );
  }

  const [results, ballotCount] = await Promise.all([
    pool.query<ElectionResultRow>(GET_ELECTION_RESULTS_QUERY, [id]),
    pool.query<{ total: number }>(
      "SELECT COUNT(*)::int AS total FROM ballots WHERE election_id = $1",
      [id],
    ),
  ]);
  const positions = new Map<string, ResultPosition>();

  for (const row of results.rows) {
    let position = positions.get(row.position_id);
    if (!position) {
      position = {
        id: row.position_id,
        title: row.position_title,
        mode: row.mode,
        maxSelections: row.max_selections,
        ballots: row.position_ballots,
        candidates: [],
      };
      positions.set(row.position_id, position);
    }
    if (row.candidate_id && row.candidate_name) {
      position.candidates.push({
        id: row.candidate_id,
        name: row.candidate_name,
        department: row.department ?? "",
        votes: row.vote_count,
      });
    }
  }

  const totalBallots = ballotCount.rows[0]?.total ?? 0;

  return (
    <div className="space-y-6 text-left">
      <header className="border-b-2 border-border pb-5">
        <h1 className="text-2xl font-heading font-medium tracking-tight text-foreground sm:text-3xl">
          Election results
        </h1>
        <p className="mt-1 wrap-break-word text-xs text-muted-foreground sm:text-sm">
          {election.election_title} · {isLive ? "Live tally" : "Final tally"}
        </p>
      </header>

      <p className="text-xs text-muted-foreground">
        {totalBallots.toLocaleString()} ballot
        {totalBallots === 1 ? "" : "s"} submitted
      </p>

      {positions.size === 0 ? (
        <div className="border border-border bg-card p-6">
          <h2 className="font-heading text-base font-medium text-foreground">
            No positions were configured
          </h2>
        </div>
      ) : (
        <div className="space-y-5">
          {[...positions.values()].map((position) => (
            <section
              key={position.id}
              className="border border-border bg-card"
              aria-labelledby={`result-${position.id}`}
            >
              <header className="flex flex-col gap-1 border-b border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <h2
                  id={`result-${position.id}`}
                  className="font-heading text-sm font-medium text-foreground"
                >
                  {position.title}
                </h2>
                <span className="text-[11px] text-muted-foreground">
                  {position.mode === "single"
                    ? "One choice"
                    : `Up to ${position.maxSelections} choices`}
                  {" · "}
                  {position.ballots.toLocaleString()} ballot
                  {position.ballots === 1 ? "" : "s"} with a selection
                </span>
              </header>

              {position.candidates.length === 0 ? (
                <p className="p-5 text-xs text-muted-foreground">
                  No approved candidates were listed for this position.
                </p>
              ) : (
                <ol className="divide-y divide-border/60">
                  {position.candidates.map((candidate) => {
                    const percentage =
                      position.ballots > 0
                        ? Math.round((candidate.votes / position.ballots) * 100)
                        : 0;

                    return (
                      <li key={candidate.id} className="space-y-2 p-4 sm:px-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <div className="min-w-0">
                            <span className="wrap-break-word font-heading text-sm font-medium text-foreground">
                              {candidate.name}
                            </span>
                            {candidate.department && (
                              <span className="ml-2 wrap-break-word text-xs text-muted-foreground">
                                {candidate.department}
                              </span>
                            )}
                          </div>
                          <span className="shrink-0 text-xs tabular-nums text-foreground">
                            {candidate.votes.toLocaleString()} · {percentage}%
                          </span>
                        </div>
                        <div
                          className="h-1.5 bg-muted"
                          role="meter"
                          aria-label={`${candidate.name}: ${percentage}% of ballots with a selection`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={percentage}
                        >
                          <div
                            className="h-full bg-brand"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ElectionResultsPage({
  params,
}: ElectionResultsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-20 animate-pulse border border-border bg-card" />
          <div className="h-56 animate-pulse border border-border bg-card" />
        </div>
      }
    >
      <ElectionResultsContent params={params} />
    </Suspense>
  );
}
