"use client";

import { useState } from "react";
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Search01Icon,
  UserGroupIcon,
} from "hugeicons-react";
import type { VoterMember } from "@/server/types/election.types";

interface VoterApprovalsPanelProps {
  voters: VoterMember[];
  onUpdateStatus: (voterId: string, status: "approved" | "rejected") => void;
  updatingAction?: { id: string; status: "approved" | "rejected" } | null;
  readOnly?: boolean;
}

type VoterFilter = "all" | "pending" | "approved" | "rejected";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatJoinedDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function VoterApprovalsPanel({
  voters,
  onUpdateStatus,
  updatingAction = null,
  readOnly = false,
}: VoterApprovalsPanelProps) {
  const [filter, setFilter] = useState<VoterFilter>("all");
  const [search, setSearch] = useState("");

  const counts: Record<VoterFilter, number> = {
    all: voters.length,
    pending: voters.filter((v) => v.status === "pending").length,
    approved: voters.filter((v) => v.status === "approved").length,
    rejected: voters.filter((v) => v.status === "rejected").length,
  };

  const query = search.trim().toLowerCase();
  const filtered = voters.filter((v) => {
    const matchesFilter = filter === "all" || v.status === filter;
    const matchesSearch =
      !query ||
      v.name.toLowerCase().includes(query) ||
      v.email.toLowerCase().includes(query);
    return matchesFilter && matchesSearch;
  });

  if (voters.length === 0) {
    return (
      <div className="border border-border bg-card p-10 text-center space-y-2">
        <div className="w-10 h-10 border border-border bg-muted/40 text-muted-foreground flex items-center justify-center mx-auto">
          <UserGroupIcon size={18} />
        </div>
        <p className="text-sm font-heading font-medium text-foreground">
          No voters have joined yet
        </p>
        <p className="text-xs font-sans text-muted-foreground">
          Participants will appear here once they join using the election code.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-left">
      {/* Search + Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="text-input h-10 px-3 w-full md:max-w-xs flex items-center gap-2.5 focus-within:border-brand">
          <Search01Icon
            size={15}
            className="text-muted-foreground shrink-0 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="bg-transparent border-0 outline-none text-xs font-sans text-foreground placeholder:text-muted-foreground flex-1 min-w-0"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 border border-border bg-muted/40 p-1 text-xs font-sans w-full md:w-auto">
          {(["all", "pending", "approved", "rejected"] as VoterFilter[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`flex-1 md:flex-initial px-3 py-1.5 capitalize transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  filter === tab
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{tab}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  ({counts[tab]})
                </span>
              </button>
            ),
          )}
        </div>
      </div>

      {/* Voters Card Grid */}
      {filtered.length === 0 ? (
        <div className="border border-border bg-card min-h-64 p-10 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-10 h-10 border border-border bg-muted/40 text-muted-foreground flex items-center justify-center">
            <Search01Icon size={18} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-heading font-medium text-foreground">
              No matching voters
            </p>
            <p className="text-xs font-sans text-muted-foreground max-w-xs">
              No voters match your current search or status filter.
            </p>
          </div>
          {(filter !== "all" || search.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
              className="btn btn-secondary h-9 px-4 text-xs cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((voter) => (
            <div
              key={voter.id}
              className="bg-card border border-border flex flex-col justify-between"
            >
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 border border-border bg-muted/40 flex items-center justify-center font-heading font-bold text-xs text-brand shrink-0">
                    {getInitials(voter.name)}
                  </div>

                  <span
                    className={`px-2.5 py-0.5 text-[10px] font-sans font-semibold uppercase tracking-wider border ${
                      voter.status === "approved"
                        ? "bg-status-confirmed/10 text-status-confirmed border-status-confirmed/30"
                        : voter.status === "pending"
                          ? "bg-brand/10 text-brand border-brand/30"
                          : "bg-status-rejected/10 text-status-rejected border-status-rejected/30"
                    }`}
                  >
                    {voter.status}
                  </span>
                </div>

                <div className="space-y-1 min-w-0">
                  <h2 className="font-heading font-semibold text-base text-foreground truncate">
                    {voter.name}
                  </h2>
                  <p className="text-xs font-sans text-muted-foreground truncate">
                    {voter.email}
                  </p>
                  <p className="text-[11px] font-sans text-muted-foreground/80 pt-1">
                    Joined {formatJoinedDate(voter.joinedAt)}
                  </p>
                </div>
              </div>

              {!readOnly ? (
                <div
                  className={`border-t border-border/60 bg-muted/10 grid ${
                    voter.status === "pending"
                      ? "grid-cols-2 divide-x divide-border/60"
                      : "grid-cols-1"
                  }`}
                >
                  {voter.status !== "approved" && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(voter.id, "approved")}
                      disabled={updatingAction?.id === voter.id}
                      className="py-2.5 px-3 text-[11px] font-heading font-bold uppercase tracking-wider text-status-confirmed hover:bg-status-confirmed/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      aria-label={`Approve ${voter.name}`}
                    >
                      {updatingAction?.id === voter.id &&
                      updatingAction.status === "approved" ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          <span>Approving...</span>
                        </>
                      ) : (
                        <>
                          <CheckmarkCircle02Icon size={14} />
                          <span>Approve</span>
                        </>
                      )}
                    </button>
                  )}

                  {voter.status !== "rejected" && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(voter.id, "rejected")}
                      disabled={updatingAction?.id === voter.id}
                      className="py-2.5 px-3 text-[11px] font-heading font-bold uppercase tracking-wider text-status-rejected hover:bg-status-rejected/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      aria-label={`Reject ${voter.name}`}
                    >
                      {updatingAction?.id === voter.id &&
                      updatingAction.status === "rejected" ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          <span>Rejecting...</span>
                        </>
                      ) : (
                        <>
                          <Cancel01Icon size={14} />
                          <span>Reject</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              ) : (
                <div className="px-5 py-3 border-t border-border/60 bg-muted/10 text-[11px] font-sans text-muted-foreground">
                  Joined {formatJoinedDate(voter.joinedAt)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
