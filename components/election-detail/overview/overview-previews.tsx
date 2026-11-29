import Link from "next/link";
import { ArrowRight01Icon } from "hugeicons-react";

interface OverviewPreviewsProps {
  basePath: string;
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

export function OverviewPreviews({ basePath }: OverviewPreviewsProps) {
  return (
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
              <span className="px-2 py-0.5 bg-muted/50 border border-border font-sans text-[10px] font-medium uppercase tracking-wider text-muted-foreground shrink-0">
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
                className={`font-sans text-[11px] tabular-nums shrink-0 ${
                  pos.count > 0 ? "text-foreground" : "text-muted-foreground/60"
                }`}
              >
                {pos.count} {pos.count === 1 ? "candidate" : "candidates"}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
