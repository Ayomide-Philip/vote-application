import Link from "next/link";
import {
  Analytics01Icon,
  CheckListIcon,
  UserGroupIcon,
  UserIcon,
} from "hugeicons-react";

interface OverviewStatsProps {
  basePath: string;
  totalPositions: number;
  totalCandidates: number;
}

export function OverviewStats({
  basePath,
  totalPositions,
  totalCandidates,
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
    {
      label: "Joined Voters",
      value: "2",
      href: `${basePath}/voters`,
      icon: UserGroupIcon,
    },
    {
      label: "Ballots Cast",
      value: "1,320",
      href: `${basePath}/results`,
      icon: Analytics01Icon,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Link
            key={stat.label}
            href={stat.href}
            className="group bg-card border border-border hover:border-brand/50 p-5 transition-colors cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-sans text-muted-foreground group-hover:text-foreground transition-colors">
                {stat.label}
              </span>
              <Icon size={16} className="text-brand shrink-0" />
            </div>
            <span className="block text-2xl sm:text-3xl font-heading font-semibold tabular-nums text-foreground">
              {stat.value}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
