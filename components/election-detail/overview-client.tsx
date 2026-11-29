"use client";

import Link from "next/link";
import {
  Analytics01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
  CheckListIcon,
  SecurityCheckIcon,
  Settings02Icon,
  Ticket01Icon,
  UserGroupIcon,
  UserIcon,
} from "hugeicons-react";
import type { CachedUserElection } from "@/server/types/election.types";
import { useElectionRole } from "./election-context";
import type { ElectionStatus } from "./types";

interface OverviewClientProps {
  electionId: string;
  election: CachedUserElection;
  status: ElectionStatus;
}

function formatDateRange(startIso: string, endIso: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${fmt.format(new Date(startIso))} — ${fmt.format(new Date(endIso))}`;
}

export function OverviewClient({
  electionId,
  election,
  status,
}: OverviewClientProps) {
  const { role } = useElectionRole();
  const isAdmin = role === "admin";
  const basePath = `/dashboard/elections/${encodeURIComponent(electionId)}`;

  const statusStyles: Record<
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

  const currentStatus = statusStyles[status];

  const directoryItems = [
    {
      label: "Open Ballot",
      description: "Review candidates and cast your secret vote.",
      href: `${basePath}/ballot`,
      icon: Ticket01Icon,
      highlight: true,
    },
    {
      label: "Candidates",
      description: isAdmin
        ? "Add and manage contesting candidates."
        : "See who is contesting before voting begins.",
      href: `${basePath}/candidates`,
      icon: UserIcon,
    },
    {
      label: "Positions",
      description: isAdmin
        ? "Configure contested offices for this ballot."
        : "View the offices up for election.",
      href: `${basePath}/positions`,
      icon: CheckListIcon,
    },
    {
      label: "Joined Voters",
      description: isAdmin
        ? "Review and approve voter participation requests."
        : "See verified participants who joined this election.",
      href: `${basePath}/voters`,
      icon: UserGroupIcon,
    },
    {
      label: "Results",
      description: "Track live turnout and vote tallies.",
      href: `${basePath}/results`,
      icon: Analytics01Icon,
    },
    ...(isAdmin
      ? [
          {
            label: "Settings",
            description: "Election visibility, eligibility, and schedule.",
            href: `${basePath}/settings`,
            icon: Settings02Icon,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8 text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-border">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 border text-[10px] font-mono font-semibold uppercase tracking-wider ${currentStatus.badge} ${currentStatus.text}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${currentStatus.dot}`} />
              {status}
            </span>
            <span className="px-2.5 py-0.5 border border-border bg-muted/40 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Code: {election.election_code}
            </span>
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

      {/* 4-Card KPI Grid (Shared for Admin & Voter) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href={`${basePath}/positions`}
          className="group bg-card border border-border hover:border-brand/50 p-5 transition-colors cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-sans text-muted-foreground">
              Positions
            </span>
            <CheckListIcon size={16} className="text-brand shrink-0" />
          </div>
          <span className="block text-2xl sm:text-3xl font-heading font-semibold tabular-nums text-foreground">
            5
          </span>
        </Link>

        <Link
          href={`${basePath}/candidates`}
          className="group bg-card border border-border hover:border-brand/50 p-5 transition-colors cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-sans text-muted-foreground">
              Candidates
            </span>
            <UserIcon size={16} className="text-brand shrink-0" />
          </div>
          <span className="block text-2xl sm:text-3xl font-heading font-semibold tabular-nums text-foreground">
            3
          </span>
        </Link>

        <Link
          href={`${basePath}/voters`}
          className="group bg-card border border-border hover:border-brand/50 p-5 transition-colors cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-sans text-muted-foreground">
              Joined Voters
            </span>
            <UserGroupIcon size={16} className="text-brand shrink-0" />
          </div>
          <span className="block text-2xl sm:text-3xl font-heading font-semibold tabular-nums text-foreground">
            2
          </span>
        </Link>

        <Link
          href={`${basePath}/results`}
          className="group bg-card border border-border hover:border-brand/50 p-5 transition-colors cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-sans text-muted-foreground">
              Ballots Cast
            </span>
            <Analytics01Icon size={16} className="text-brand shrink-0" />
          </div>
          <span className="block text-2xl sm:text-3xl font-heading font-semibold tabular-nums text-foreground">
            1,320
          </span>
        </Link>
      </div>

      {/* Election Brief Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-border bg-card divide-y sm:divide-y-0 sm:divide-x divide-border/70">
        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            <Calendar03Icon size={13} className="text-brand shrink-0" />
            <span>Voting Window</span>
          </div>
          <p className="text-xs font-mono font-medium text-foreground">
            {formatDateRange(election.start_time, election.end_time)}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Eligibility &amp; Type
          </div>
          <p className="text-xs font-sans font-medium text-foreground capitalize">
            {election.election_type}
            {election.election_domain_label
              ? ` • ${election.election_domain_label}`
              : ""}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Organizer
          </div>
          <p className="text-xs font-sans font-medium text-foreground truncate">
            {election.admin_fullname}
          </p>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            <SecurityCheckIcon
              size={13}
              className="text-status-confirmed shrink-0"
            />
            <span>Your Access</span>
          </div>
          <p className="text-xs font-sans font-semibold text-foreground capitalize">
            {isAdmin ? "Administrator" : election.voter_status ?? "Voter"}
          </p>
        </div>
      </div>

      {/* Workspace Directory */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-muted-foreground">
            Explore Election
          </h2>
          <span className="text-[11px] font-mono text-muted-foreground">
            {directoryItems.length} sections
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {directoryItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group p-5 border transition-colors flex flex-col justify-between gap-4 ${
                  item.highlight
                    ? "bg-brand/5 border-brand/50 hover:border-brand"
                    : "bg-card border-border hover:border-brand/50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-9 h-9 border flex items-center justify-center shrink-0 ${
                      item.highlight
                        ? "bg-brand text-black border-brand"
                        : "bg-muted/50 border-border text-foreground"
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <ArrowRight01Icon
                    size={16}
                    className="text-muted-foreground group-hover:text-brand group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-heading font-semibold text-foreground group-hover:text-brand transition-colors">
                    {item.label}
                  </h3>
                  <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
