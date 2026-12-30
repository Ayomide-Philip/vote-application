"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Analytics01Icon,
  CheckmarkCircle02Icon,
  Shield01Icon,
  Time02Icon,
} from "hugeicons-react";

interface ElectionAnalytics {
  election_id: string;
  election_title: string;
  election_code: string;
  domain_label: string;
  eligible_voters: number;
  ballots_cast: number;
  pending_voters: number;
  turnout_rate: number;
  concluded: boolean;
  active: boolean;
  results_visibility: "REAL_TIME" | "POST_ELECTION";
}

interface AnalyticsResponse {
  summary: {
    turnout_rate: number;
    total_ballots: number;
    total_eligible: number;
    elections_count: number;
    concluded_count: number;
    active_count: number;
  };
  elections: ElectionAnalytics[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadAnalytics() {
      try {
        const response = await fetch("/api/dashboard/analytics", {
          cache: "no-store",
        });
        const result = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(result.error || "Unable to load analytics.");
          return;
        }
        setData(result as AnalyticsResponse);
      } catch {
        if (!cancelled) setError("Unable to load analytics.");
      }
    }

    void loadAnalytics();
    return () => {
      cancelled = true;
    };
  }, []);

  const summary = data?.summary;

  return (
    <div className="space-y-8">
      <div className="text-left pb-6 border-b-2 border-border">
        <h1 className="text-2xl sm:text-3xl font-medium font-heading tracking-tight text-foreground">
          Analytics &amp; Turnout
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Aggregate participation across elections you created, joined, or stood
          in. Individual ballots remain anonymous.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-status-rejected/30 bg-status-rejected/10 p-4 text-sm text-status-rejected"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border-2 border-border p-5 text-left">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Analytics01Icon size={16} className="text-brand" />
            <span className="text-xs font-heading font-bold uppercase tracking-wider">
              Overall Participation
            </span>
          </div>
          <div className="mt-3 text-3xl font-heading font-medium text-foreground">
            {summary ? `${summary.turnout_rate.toFixed(1)}%` : "—"}
          </div>
          <span className="text-[11px] font-mono text-muted-foreground mt-1 block">
            {summary
              ? `${summary.total_ballots.toLocaleString()} / ${summary.total_eligible.toLocaleString()} eligible`
              : "Loading..."}
          </span>
        </div>

        <div className="bg-card border-2 border-border p-5 text-left">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Shield01Icon size={16} className="text-brand" />
            <span className="text-xs font-heading font-bold uppercase tracking-wider">
              Total Ballots Cast
            </span>
          </div>
          <div className="mt-3 text-3xl font-heading font-medium text-foreground">
            {summary ? summary.total_ballots.toLocaleString() : "—"}
          </div>
          <span className="text-[11px] font-mono text-muted-foreground mt-1 block">
            {summary
              ? `Across ${summary.elections_count} elections`
              : "Loading..."}
          </span>
        </div>

        <div className="bg-card border-2 border-border p-5 text-left">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Time02Icon size={16} className="text-brand" />
            <span className="text-xs font-heading font-bold uppercase tracking-wider">
              Active Elections
            </span>
          </div>
          <div className="mt-3 text-3xl font-heading font-medium text-foreground">
            {summary ? summary.active_count : "—"}
          </div>
          <span className="text-[11px] font-mono text-muted-foreground mt-1 block">
            Voting window open
          </span>
        </div>

        <div className="bg-card border-2 border-border p-5 text-left">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <CheckmarkCircle02Icon size={16} className="text-brand" />
            <span className="text-xs font-heading font-bold uppercase tracking-wider">
              Concluded Elections
            </span>
          </div>
          <div className="mt-3 text-3xl font-heading font-medium text-foreground">
            {summary ? summary.concluded_count : "—"}
          </div>
          <span className="text-[11px] font-mono text-muted-foreground mt-1 block">
            Final tallies available
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-heading font-medium text-foreground text-left">
          Turnout by Election
        </h2>

        {data?.elections.length === 0 && (
          <div className="bg-card border-2 border-border p-8 text-left">
            <p className="text-sm text-muted-foreground">
              No elections yet. Create or join one to see participation metrics.
            </p>
          </div>
        )}

        {data && data.elections.length > 0 && (
          <div className="bg-card border-2 border-border overflow-x-auto text-left">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="border-b-2 border-border bg-muted/40 font-heading font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 px-4 text-left">Election</th>
                  <th className="py-3 px-4 text-left">Domain Filter</th>
                  <th className="py-3 px-4 text-right">Approved</th>
                  <th className="py-3 px-4 text-right">Ballots Cast</th>
                  <th className="py-3 px-4 text-right">Turnout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.elections.map((item) => (
                  <tr key={item.election_id} className="hover:bg-muted/20">
                    <td className="py-3.5 px-4 font-sans">
                      <Link
                        href={`/dashboard/elections/${item.election_id}/settings`}
                        className="font-medium text-foreground hover:text-brand"
                      >
                        {item.election_title}
                      </Link>
                      <span className="block mt-0.5 font-mono text-[10px] text-muted-foreground uppercase">
                        {item.election_code} ·{" "}
                        {item.concluded
                          ? "Concluded"
                          : item.active
                            ? "Active"
                            : "Upcoming"}
                        {item.active &&
                          item.results_visibility === "REAL_TIME" &&
                          " · Live tallies"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-brand">
                      {item.domain_label}
                    </td>
                    <td className="py-3.5 px-4 text-right text-muted-foreground">
                      {item.eligible_voters.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right text-foreground font-bold">
                      {item.ballots_cast.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right text-status-confirmed font-bold">
                      {item.turnout_rate.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
