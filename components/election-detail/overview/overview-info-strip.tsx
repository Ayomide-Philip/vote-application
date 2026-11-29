import type {
  CachedElectionDetails,
  CachedUserElectionRoleAndStatus,
} from "@/server/types/election.types";

interface OverviewInfoStripProps {
  election: CachedElectionDetails;
  isAdmin: boolean;
  voterStatus: CachedUserElectionRoleAndStatus["status"];
}

function formatDateRange(startIso: string, endIso: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${fmt.format(new Date(startIso))} — ${fmt.format(new Date(endIso))}`;
}

export function OverviewInfoStrip({
  election,
  isAdmin,
  voterStatus,
}: OverviewInfoStripProps) {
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
  );
}
