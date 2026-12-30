"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  CheckmarkCircle02Icon,
  Shield01Icon,
  Ticket01Icon,
} from "hugeicons-react";

interface VotingRecord {
  election_id: string;
  election_title: string;
  election_code: string;
  voted_at: string | null;
  end_time: string;
  concluded: boolean;
  results_visible: boolean;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function VotingHistoryPage() {
  const [records, setRecords] = useState<VotingRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      try {
        const response = await fetch("/api/dashboard/history", {
          cache: "no-store",
        });
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(data.error || "Unable to load voting history.");
          return;
        }
        setRecords(Array.isArray(data.records) ? data.records : []);
      } catch {
        if (!cancelled) setError("Unable to load voting history.");
      }
    }

    void loadHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left pb-6 border-b-2 border-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium font-heading tracking-tight text-foreground">
            Voting History
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Elections where your ballot has been recorded. Your choices stay
            anonymous and receipt codes are shown only once at submission.
          </p>
        </div>

        <Link
          href="/verify"
          className="btn btn-secondary h-11 px-5 text-xs font-bold tracking-wider flex items-center gap-2 self-start sm:self-auto"
        >
          <Shield01Icon size={16} />
          <span>Verify a Receipt</span>
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-status-rejected/30 bg-status-rejected/10 p-4 text-sm text-status-rejected"
        >
          {error}
        </div>
      )}

      {!records && !error && (
        <div className="bg-card border-2 border-border p-8 text-sm text-muted-foreground animate-pulse">
          Loading voting history...
        </div>
      )}

      {records?.length === 0 && (
        <div className="bg-card border-2 border-border p-8 text-left space-y-3">
          <h2 className="text-lg font-heading font-medium text-foreground">
            No ballots cast yet
          </h2>
          <p className="text-sm text-muted-foreground">
            Once you vote in an election, it will appear here.
          </p>
          <Link
            href="/dashboard/joined"
            className="btn btn-primary h-10 px-4 text-xs font-bold inline-flex items-center gap-2"
          >
            <Ticket01Icon size={14} />
            <span>View joined ballots</span>
          </Link>
        </div>
      )}

      <div className="space-y-4">
        {records?.map((record) => (
          <div
            key={record.election_id}
            className="bg-card border-2 border-border p-6 text-left flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-foreground/30 transition-colors"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs px-2 py-0.5 bg-muted border border-border text-foreground font-semibold uppercase">
                  {record.election_code}
                </span>

                {record.concluded ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-status-confirmed/10 border border-status-confirmed/30 text-status-confirmed font-mono text-[10px] uppercase font-medium">
                    <CheckmarkCircle02Icon size={11} />
                    Election Concluded
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-brand/10 border border-brand/30 text-brand font-mono text-[10px] uppercase font-medium">
                    <Shield01Icon size={11} />
                    Ballot Sealed
                  </span>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-heading font-medium text-foreground">
                {record.election_title}
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-muted-foreground">
                <span>
                  Voted: {record.voted_at ? formatDate(record.voted_at) : "Recorded"}
                </span>
                <span>•</span>
                <span>
                  {record.concluded
                    ? "Counted in final tally"
                    : `Counted when voting closes ${formatDate(record.end_time)}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {record.results_visible && (
                <Link
                  href={`/dashboard/elections/${record.election_id}/results`}
                  className="btn btn-secondary h-10 px-4 text-xs font-bold flex items-center gap-2"
                >
                  <span>View Results</span>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-muted-foreground text-left border-t border-border pt-4">
        Saved your 16-character receipt code?{" "}
        <Link href="/verify" className="text-brand underline underline-offset-2">
          Check its recording status
        </Link>{" "}
        without revealing your identity or choices.
      </p>
    </div>
  );
}
