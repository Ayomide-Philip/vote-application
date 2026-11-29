"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Analytics01Icon,
  ArrowRight01Icon,
  CheckListIcon,
  Copy01Icon,
  Ticket01Icon,
  UserGroupIcon,
  UserIcon,
} from "hugeicons-react";
import type {
  CachedElectionDetails,
  CachedUserElectionRoleAndStatus,
  ElectionStatus,
} from "@/server/types/election.types";
import { useElectionRole } from "../election-context";

interface OverviewClientProps {
  electionId: string;
  election: CachedElectionDetails;
  voterStatus: CachedUserElectionRoleAndStatus["status"];
  status: ElectionStatus;
}

const PREVIEW_CANDIDATES = [
  {
    id: "cand-1",
    name: "Toluwani Adeleke",
    position: "President",
    department: "Computer Science & Engineering",
  },
  {
    id: "cand-2",
    name: "Chukwudi Nnamdi",
    position: "President",
    department: "Mechanical Engineering",
  },
  {
    id: "cand-3",
    name: "Zainab Balogun",
    position: "Vice President",
    department: "Chemical Engineering",
  },
];

const PREVIEW_POSITIONS = [
  { title: "President", count: 2 },
  { title: "Vice President", count: 1 },
  { title: "General Secretary", count: 0 },
  { title: "Financial Secretary", count: 0 },
  { title: "Public Relations Officer", count: 0 },
];

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
  voterStatus,
  status,
}: OverviewClientProps) {
  const { role } = useElectionRole();
  const isAdmin = role === "admin";
  const basePath = `/dashboard/elections/${encodeURIComponent(electionId)}`;
  const [copied, setCopied] = useState(false);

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

  const handleCopyCode = () => {
    navigator.clipboard.writeText(election.election_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const metadataItems = [
    {
      label: "Voting Window",
      value: formatDateRange(election.start_time, election.end_time),
      mono: true,
    },
    {
      label: "Visibility",
      value: election.election_type,
      capitalize: true,
    },
    ...(election.election_domain_label
      ? [
          {
            label: "Eligibility Scope",
            value: election.election_domain_label,
            mono: true,
          },
        ]
      : []),
    {
      label: "Organizer",
      value: election.admin_fullname,
    },
    {
      label: "Your Access",
      value: isAdmin ? "Admin" : (voterStatus ?? "Voter"),
      capitalize: true,
      accent:
        isAdmin || voterStatus === "approved"
          ? "text-status-confirmed"
          : voterStatus === "pending"
            ? "text-brand"
            : "text-status-rejected",
    },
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

      {/* 4-Card KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href={`${basePath}/positions`}
          className="group bg-card border border-border hover:border-brand/50 p-5 transition-colors cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-sans text-muted-foreground group-hover:text-foreground transition-colors">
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
            <span className="text-xs font-sans text-muted-foreground group-hover:text-foreground transition-colors">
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
            <span className="text-xs font-sans text-muted-foreground group-hover:text-foreground transition-colors">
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
            <span className="text-xs font-sans text-muted-foreground group-hover:text-foreground transition-colors">
              Ballots Cast
            </span>
            <Analytics01Icon size={16} className="text-brand shrink-0" />
          </div>
          <span className="block text-2xl sm:text-3xl font-heading font-semibold tabular-nums text-foreground">
            1,320
          </span>
        </Link>
      </div>

      {/* Minimalist Info Strip Card */}
      <div className="bg-card border border-border px-5 py-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-4 gap-x-6">
        {metadataItems.map((item) => (
          <div key={item.label} className="space-y-1 min-w-0">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              {item.label}
            </span>
            <span
              className={`block text-xs font-medium truncate ${
                item.mono ? "font-mono" : "font-sans"
              } ${item.capitalize ? "capitalize" : ""} ${
                item.accent ?? "text-foreground"
              }`}
            >
              {item.value}
            </span>
          </div>
        ))}
      </div>

      {/* Candidates & Positions Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Candidates Preview (2/3) */}
        <div className="lg:col-span-2 bg-card border border-border">
          <div className="px-5 py-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-foreground">
              Contesting Candidates
            </h2>
            <Link
              href={`${basePath}/candidates`}
              className="inline-flex items-center gap-1 text-xs font-sans font-medium text-brand hover:underline"
            >
              <span>View all</span>
              <ArrowRight01Icon size={13} />
            </Link>
          </div>

          <div className="divide-y divide-border/60">
            {PREVIEW_CANDIDATES.map((candidate) => (
              <Link
                key={candidate.id}
                href={`${basePath}/candidates`}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-muted/30 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 border border-border bg-muted/50 flex items-center justify-center font-heading font-bold text-[11px] text-foreground shrink-0">
                    {getInitials(candidate.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground group-hover:text-brand transition-colors truncate">
                      {candidate.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {candidate.department}
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 bg-muted/50 border border-border font-mono text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
                  {candidate.position}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Positions Preview (1/3) */}
        <div className="bg-card border border-border">
          <div className="px-5 py-3.5 border-b border-border bg-muted/20 flex items-center justify-between">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-foreground">
              Contested Positions
            </h2>
            <Link
              href={`${basePath}/positions`}
              className="inline-flex items-center gap-1 text-xs font-sans font-medium text-brand hover:underline"
            >
              <span>View all</span>
              <ArrowRight01Icon size={13} />
            </Link>
          </div>

          <div className="divide-y divide-border/60">
            {PREVIEW_POSITIONS.map((pos) => (
              <Link
                key={pos.title}
                href={`${basePath}/positions`}
                className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs font-sans hover:bg-muted/30 transition-colors group"
              >
                <span className="text-foreground group-hover:text-brand transition-colors truncate">
                  {pos.title}
                </span>
                <span
                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                    pos.count > 0
                      ? "text-foreground"
                      : "text-muted-foreground/60"
                  }`}
                >
                  {pos.count} {pos.count === 1 ? "candidate" : "candidates"}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
