"use client";

import { useState, useEffect } from "react";
import {
  DashboardHero,
  DashboardStats,
  ElectionsSection,
  ElectionInspectModal,
  JoinElectionModal,
  ElectionCardItem,
  ElectionFilter,
  ElectionRoleFilter,
  useElections,
  StatCardItem,
} from "@/components/dashboard";
import {
  CheckListIcon,
  CheckmarkCircle02Icon,
  Shield01Icon,
  Time02Icon,
} from "hugeicons-react";

interface DashboardStatsResponse {
  total_elections: number;
  total_ballots: number;
  total_approved_voters: number;
  active_elections: number;
  concluded_elections: number;
  avg_turnout: number;
}

export default function DashboardPage() {
  const { elections, isLoading, reload } = useElections("all");
  const [stats, setStats] = useState<StatCardItem[] | null>(null);
  const [filter, setFilter] = useState<ElectionFilter>("All");
  const [roleFilter, setRoleFilter] = useState<ElectionRoleFilter>("All");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [inspectingElection, setInspectingElection] =
    useState<ElectionCardItem | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      try {
        const response = await fetch("/api/dashboard/stats", {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = (await response.json()) as DashboardStatsResponse;
        if (cancelled) return;

        setStats([
          {
            label: "Total Elections",
            value: data.total_elections.toLocaleString(),
            pill: "Your ballots",
            isPositive: true,
            icon: CheckmarkCircle02Icon,
          },
          {
            label: "Total Ballots Cast",
            value: data.total_ballots.toLocaleString(),
            pill: `${data.total_approved_voters.toLocaleString()} eligible`,
            isPositive: true,
            icon: Shield01Icon,
          },
          {
            label: "Avg Turnout Rate",
            value: `${data.avg_turnout.toFixed(1)}%`,
            pill: "Approved voters",
            isPositive: true,
            icon: Time02Icon,
          },
          {
            label: "Active Elections",
            value: data.active_elections.toLocaleString(),
            pill: `${data.concluded_elections} concluded`,
            isPositive: false,
            icon: CheckListIcon,
          },
        ]);
      } catch {
        // Keep the loading state if stats cannot be fetched.
      }
    }

    void loadStats();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInspectingElection(null);
        setIsJoinModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-8">
      <DashboardHero onOpenJoinModal={() => setIsJoinModalOpen(true)} />
      <DashboardStats stats={stats} />
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="h-64 bg-card border border-border/60 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <ElectionsSection
          elections={elections}
          filter={filter}
          onFilterChange={setFilter}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          onCopyCode={handleCopyCode}
          copiedCode={copiedCode}
        />
      )}
      <ElectionInspectModal
        election={inspectingElection}
        onClose={() => setInspectingElection(null)}
        onCopyCode={handleCopyCode}
        copiedCode={copiedCode}
      />
      <JoinElectionModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
        onJoined={reload}
      />
    </div>
  );
}
