"use client";

import { useState } from "react";
import Link from "next/link";
import { Analytics01Icon, Copy01Icon, Ticket01Icon } from "hugeicons-react";
import type {
  CachedElectionDetails,
  ElectionStatus,
} from "@/server/types/election.types";

interface OverviewHeaderProps {
  basePath: string;
  election: CachedElectionDetails;
  status: ElectionStatus;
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
    dot: "bg-status-upcoming",
    badge: "border-status-upcoming/30 bg-status-upcoming/10",
    text: "text-status-upcoming",
  },
  Concluded: {
    dot: "bg-muted-foreground",
    badge: "border-border bg-muted/40",
    text: "text-muted-foreground",
  },
};

export function OverviewHeader({
  basePath,
  election,
  status,
}: OverviewHeaderProps) {
  const [copied, setCopied] = useState(false);
  const currentStatus = STATUS_STYLES[status];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(election.election_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-border">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border text-[10px] font-mono font-semibold uppercase tracking-wider ${currentStatus.badge} ${currentStatus.text}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${currentStatus.dot}`}
            />
            {status}
          </span>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 border border-border bg-muted/40 hover:bg-muted font-mono text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Copy election code"
          >
            <span>{copied ? "Copied" : election.election_code}</span>
            <Copy01Icon size={11} />
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl font-medium font-heading tracking-tight text-foreground">
          {election.election_title}
        </h1>
        {election.election_description && (
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-sans max-w-2xl">
            {election.election_description}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-auto">
        <Link
          href={`${basePath}/results`}
          className="btn btn-secondary h-10 px-4 text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
        >
          <Analytics01Icon size={15} />
          <span>Results</span>
        </Link>

        <Link
          href={`${basePath}/ballot`}
          className="btn btn-primary h-10 px-5 text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
        >
          <Ticket01Icon size={15} />
          <span>Open Ballot</span>
        </Link>
      </div>
    </div>
  );
}
