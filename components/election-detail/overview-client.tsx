"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Analytics01Icon,
  ArrowRight01Icon,
  Calendar03Icon,
  CheckListIcon,
  CheckmarkCircle02Icon,
  Copy01Icon,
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

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function OverviewClient({
  electionId,
  election,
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

  const timelineSteps = [
    {
      label: "Setup & Registration",
      detail:
        election.election_type === "public"
          ? "Public — eligible voters join automatically"
          : "Private — admin approves join requests",
      done: status !== "Upcoming",
      active: status === "Upcoming",
    },
    {
      label: "Voting Opens",
      detail: formatDateTime(election.start_time),
      done: status === "Concluded",
      active: status === "Active",
    },
    {
      label: "Voting Closes",
      detail: formatDateTime(election.end_time),
      done: status === "Concluded",
      active: false,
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

      {/* 4-Card KPI Grid */}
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

      {/* Meaningful Lower Workspace: Timeline + Access/Action Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Election Schedule & Rules (2/3) */}
        <div className="lg:col-span-2 border border-border bg-card flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-border bg-muted/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar03Icon size={15} className="text-brand shrink-0" />
                <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-foreground">
                  Election Schedule &amp; Rules
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-border bg-background hover:bg-muted text-[11px] font-mono text-foreground transition-colors cursor-pointer"
                title="Copy election code"
              >
                <span>{copied ? "Copied!" : election.election_code}</span>
                <Copy01Icon size={12} className="text-muted-foreground" />
              </button>
            </div>

            {/* 3-Step Timeline */}
            <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-border/70">
              {timelineSteps.map((step, index) => (
                <div
                  key={step.label}
                  className={`p-4 border space-y-2 ${
                    step.active
                      ? "border-brand/60 bg-brand/5"
                      : step.done
                        ? "border-status-confirmed/30 bg-status-confirmed/5"
                        : "border-border/80 bg-muted/15"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      0{index + 1}
                    </span>
                    {step.done ? (
                      <CheckmarkCircle02Icon
                        size={14}
                        className="text-status-confirmed shrink-0"
                      />
                    ) : step.active ? (
                      <span className="px-1.5 py-0.5 bg-brand/20 text-brand font-mono text-[9px] font-bold uppercase tracking-wider">
                        Now
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs font-heading font-semibold text-foreground">
                    {step.label}
                  </p>
                  <p className="text-[11px] font-sans text-muted-foreground leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Organizer & Eligibility Footer */}
          <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-sans bg-muted/10">
            <div className="space-y-0.5">
              <span className="text-[11px] text-muted-foreground block">
                Organizer
              </span>
              <span className="font-medium text-foreground truncate block">
                {election.admin_fullname}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] text-muted-foreground block">
                Visibility
              </span>
              <span className="font-medium text-foreground capitalize block">
                {election.election_type}
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-[11px] text-muted-foreground block">
                Eligibility Scope
              </span>
              <span className="font-mono text-foreground block truncate">
                {election.election_domain_label || "All verified accounts"}
              </span>
            </div>
          </div>
        </div>

        {/* Role-Aware Status & Next Step Card (1/3) */}
        <div className="border border-border bg-card flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-border bg-muted/20 flex items-center gap-2">
              <SecurityCheckIcon
                size={15}
                className="text-status-confirmed shrink-0"
              />
              <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-foreground">
                {isAdmin ? "Admin Controls" : "Your Eligibility"}
              </h2>
            </div>

            <div className="p-5 space-y-4">
              {isAdmin ? (
                <>
                  <p className="text-xs font-sans text-muted-foreground leading-relaxed">
                    You are managing this election as an{" "}
                    <strong className="text-foreground">administrator</strong>.
                    Make sure positions, candidates, and voter approvals are
                    ready before voting opens.
                  </p>

                  <div className="space-y-2">
                    <Link
                      href={`${basePath}/candidates`}
                      className="flex items-center justify-between px-3.5 py-2.5 border border-border hover:border-brand/50 bg-background hover:bg-muted/30 text-xs font-sans transition-colors group"
                    >
                      <span className="font-medium text-foreground">
                        Manage Candidates
                      </span>
                      <ArrowRight01Icon
                        size={14}
                        className="text-muted-foreground group-hover:text-brand"
                      />
                    </Link>
                    <Link
                      href={`${basePath}/voters`}
                      className="flex items-center justify-between px-3.5 py-2.5 border border-border hover:border-brand/50 bg-background hover:bg-muted/30 text-xs font-sans transition-colors group"
                    >
                      <span className="font-medium text-foreground">
                        Review Voter Requests
                      </span>
                      <ArrowRight01Icon
                        size={14}
                        className="text-muted-foreground group-hover:text-brand"
                      />
                    </Link>
                    <Link
                      href={`${basePath}/settings`}
                      className="flex items-center justify-between px-3.5 py-2.5 border border-border hover:border-brand/50 bg-background hover:bg-muted/30 text-xs font-sans transition-colors group"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-foreground">
                        <Settings02Icon
                          size={14}
                          className="text-muted-foreground"
                        />
                        Election Settings
                      </span>
                      <ArrowRight01Icon
                        size={14}
                        className="text-muted-foreground group-hover:text-brand"
                      />
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3.5 border border-border bg-muted/20 space-y-1">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                      Voter Status
                    </span>
                    <span
                      className={`text-sm font-heading font-semibold capitalize ${
                        election.voter_status === "approved"
                          ? "text-status-confirmed"
                          : election.voter_status === "pending"
                            ? "text-brand"
                            : "text-status-rejected"
                      }`}
                    >
                      {election.voter_status ?? "Registered"}
                    </span>
                  </div>

                  <p className="text-xs font-sans text-muted-foreground leading-relaxed">
                    {election.voter_status === "pending"
                      ? "Your request to join is awaiting administrator approval. You can still preview positions and candidates below."
                      : status === "Upcoming"
                        ? "Voting hasn't started yet. Review the candidates and positions ahead of time so you're ready when the ballot opens."
                        : status === "Active"
                          ? "The ballot is currently open. Review the candidates and cast your secret vote before the window closes."
                          : "Voting has concluded. Check the results page to see the final tallies."}
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="p-5 pt-0">
            {isAdmin || status !== "Concluded" ? (
              <Link
                href={`${basePath}/ballot`}
                className="btn btn-primary w-full h-10 text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Ticket01Icon size={15} />
                <span>
                  {status === "Upcoming" ? "Preview Ballot" : "Go to Ballot"}
                </span>
              </Link>
            ) : (
              <Link
                href={`${basePath}/results`}
                className="btn btn-primary w-full h-10 text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Analytics01Icon size={15} />
                <span>View Final Results</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
