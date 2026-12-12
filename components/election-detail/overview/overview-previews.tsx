import Link from "next/link";
import { ArrowRight01Icon } from "hugeicons-react";
import type {
  CachedElectionCandidate,
  PositionItem,
} from "@/server/types/election.types";

interface OverviewPreviewsProps {
  basePath: string;
  candidates: CachedElectionCandidate[];
  positions: PositionItem[];
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function OverviewPreviews({
  basePath,
  candidates,
  positions,
}: OverviewPreviewsProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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
          {candidates.length === 0 ? (
            <p className="px-5 py-6 text-xs text-muted-foreground">
              No candidates have been added yet.
            </p>
          ) : (
            candidates.slice(0, 5).map((candidate) => (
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
                  {candidate.position_title}
                </span>
              </Link>
            ))
          )}
        </div>
      </div>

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
          {positions.length === 0 ? (
            <p className="px-5 py-6 text-xs text-muted-foreground">
              No positions have been added yet.
            </p>
          ) : (
            positions.slice(0, 5).map((position) => (
              <Link
                key={position.id}
                href={`${basePath}/positions`}
                className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs font-sans hover:bg-muted/30 transition-colors group"
              >
                <span className="text-foreground group-hover:text-brand transition-colors truncate">
                  {position.title}
                </span>
                <span
                  className={`font-sans text-[11px] tabular-nums shrink-0 ${
                    position.total_candidate > 0
                      ? "text-foreground"
                      : "text-muted-foreground/60"
                  }`}
                >
                  {position.total_candidate}{" "}
                  {position.total_candidate === 1 ? "candidate" : "candidates"}
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
