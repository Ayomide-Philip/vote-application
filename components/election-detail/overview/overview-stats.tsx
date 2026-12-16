import Link from "next/link";
import {
  Analytics01Icon,
  CheckListIcon,
  UserGroupIcon,
  UserIcon,
} from "hugeicons-react";
import type { ElectionRole } from "@/server/types/election.types";

interface OverviewStatsProps {
  basePath: string;
  totalPositions: number;
  totalCandidates: number;
  totalVoters: number;
  role: ElectionRole;
}

export function OverviewStats({
  basePath,
  totalPositions,
  totalCandidates,
  totalVoters,
  role,
}: OverviewStatsProps) {
  const stats = [
    {
      label: "Positions",
      value: totalPositions,
      href: `${basePath}/positions`,
      icon: CheckListIcon,
    },
    {
      label: "Candidates",
      value: totalCandidates,
      href: `${basePath}/candidates`,
      icon: UserIcon,
    },
    role === "admin"
      ? {
          label: "Joined Voters",
          value: totalVoters,
          href: `${basePath}/voters`,
          icon: UserGroupIcon,
        }
      : {
          label: "Your Role",
          value: role === "candidate" ? "Candidate" : "Voter",
          href: null,
          icon: UserGroupIcon,
        },
    {
      label: "Ballots Cast",
      value: 0,
      href: `${basePath}/results`,
      icon: Analytics01Icon,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const content = (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-sans text-muted-foreground">
                {stat.label}
              </span>
              <Icon size={16} className="text-brand shrink-0" />
            </div>
            <span className="block wrap-break-word text-2xl sm:text-3xl font-heading font-semibold tabular-nums text-foreground">
              {stat.value}
            </span>
          </div>
        );
        const className =
          "bg-card border border-border p-5 transition-colors " +
          (stat.href
            ? "group cursor-pointer hover:border-brand/50"
            : "cursor-default");

        return stat.href ? (
          <Link key={stat.label} href={stat.href} className={className}>
            {content}
          </Link>
        ) : (
          <div key={stat.label} className={className}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
