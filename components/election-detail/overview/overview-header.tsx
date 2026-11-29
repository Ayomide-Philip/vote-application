"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Analytics01Icon,
  Clock01Icon,
  Copy01Icon,
  Ticket01Icon,
} from "hugeicons-react";
import type {
  CachedElectionDetails,
  ElectionStatus,
} from "@/server/types/election.types";

interface OverviewHeaderProps {
  basePath: string;
  election: CachedElectionDetails;
}

const STATUS_STYLES: Record<
  ElectionStatus,
  { dot: string; badge: string; text: string }
> = {
  Active: {
    dot: "bg-status-confirmed animate-pulse",
    badge: "border-status-confirmed/30 bg-status-confirmed/10",
    text: "text-status-confirmed",
  },
  Upcoming: {
    dot: "bg-brand",
    badge: "border-brand/30 bg-brand/10",
    text: "text-brand",
  },
  Concluded: {
    dot: "bg-muted-foreground",
    badge: "border-border bg-muted/40",
    text: "text-muted-foreground",
  },
};

function formatDuration(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function getTimeSummary(
  now: number,
  startIso: string,
  endIso: string,
): { status: ElectionStatus; label: string } {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();

  if (now < start) {
    return {
      status: "Upcoming",
      label: `Starts in ${formatDuration(start - now)}`,
    };
  }
  if (now < end) {
    return {
      status: "Active",
      label: `Ends in ${formatDuration(end - now)}`,
    };
  }
  return {
    status: "Concluded",
    label: "Ended",
  };
}

export function OverviewHeader({ basePath, election }: OverviewHeaderProps) {
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timeout = setTimeout(update, 0);
    const interval = setInterval(update, 30_000);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  const timeSummary =
    now !== null
      ? getTimeSummary(now, election.start_time, election.end_time)
      : null;
  const currentStatus = timeSummary
    ? STATUS_STYLES[timeSummary.status]
    : STATUS_STYLES.Upcoming;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(election.election_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-border">
      <div className="w-full sm:w-auto min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {timeSummary && (
            <>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border text-[10px] font-sans font-semibold uppercase tracking-wider ${currentStatus.badge} ${currentStatus.text}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${currentStatus.dot}`}
                />
                {timeSummary.status}
              </span>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 border border-border bg-card font-sans text-[10px] font-medium uppercase tracking-wider text-foreground">
                <Clock01Icon size={11} className="text-brand shrink-0" />
                <span>{timeSummary.label}</span>
              </span>
            </>
          )}

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 border border-border bg-muted/40 hover:bg-muted font-sans text-[10px] font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Copy election code"
          >
            <span>{copied ? "Copied" : election.election_code}</span>
            <Copy01Icon size={11} />
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl capitalize font-medium font-heading tracking-tight text-foreground">
          {election.election_title}
        </h1>
        {election.election_description && (
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-sans max-w-2xl">
            {election.election_description}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto shrink-0">
        <Link
          href={`${basePath}/results`}
          className="btn btn-secondary h-10 px-4 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
        >
          <Analytics01Icon size={15} />
          <span>Results</span>
        </Link>

        <Link
          href={`${basePath}/ballot`}
          className="btn btn-primary h-10 px-5 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
        >
          <Ticket01Icon size={15} />
          <span>Open Ballot</span>
        </Link>
      </div>
    </div>
  );
}
