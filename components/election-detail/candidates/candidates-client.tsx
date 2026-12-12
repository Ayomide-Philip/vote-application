"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import {
  Delete02Icon,
  LockKeyIcon,
  UserAdd01Icon,
  UserIcon,
} from "hugeicons-react";
import type {
  CandidateApplicationPosition,
  CachedElectionCandidate,
  CachedElectionVoter,
  PositionItem,
} from "@/server/types/election.types";
import { useElectionRole } from "../election-context";
import { AddElectionCandidateModal } from "./add-election-candidate-modal";

interface CandidatesClientProps {
  electionId: string;
  initialCandidates: CachedElectionCandidate[];
  positions: PositionItem[];
  voters: CachedElectionVoter[];
  startTime: string;
  endTime: string;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function isPresident(title: string) {
  return title.trim().toLowerCase() === "president";
}

function getManifestoPreview(manifesto: string) {
  const characters = Array.from(manifesto);
  return characters.length > 100
    ? `${characters.slice(0, 100).join("")}…`
    : manifesto;
}

export function CandidatesClient({
  electionId,
  initialCandidates,
  positions,
  voters,
  startTime,
  endTime,
}: CandidatesClientProps) {
  const router = useRouter();
  const { role } = useElectionRole();
  const isAdmin = role === "admin";

  const [candidates, setCandidates] =
    useState<CachedElectionCandidate[]>(initialCandidates);
  const [pendingApplications, setPendingApplications] = useState<
    CachedElectionCandidate[]
  >([]);
  const [application, setApplication] =
    useState<CachedElectionCandidate | null>(null);
  const [openPositions, setOpenPositions] = useState<
    CandidateApplicationPosition[]
  >([]);
  const [applicationDataLoaded, setApplicationDataLoaded] = useState(false);
  const [isApprovedVoter, setIsApprovedVoter] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState("All");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadApplications = async () => {
      try {
        const res = await fetch(
          `/api/election/${encodeURIComponent(electionId)}/candidates/applications`,
        );
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            json.error || "Unable to load candidate applications.",
          );
        }

        if (cancelled) return;

        if (isAdmin) {
          setPendingApplications(
            Array.isArray(json.applications) ? json.applications : [],
          );
          return;
        }

        setApplication(json.application ?? null);
        setOpenPositions(
          Array.isArray(json.openPositions) ? json.openPositions : [],
        );
        setIsApprovedVoter(json.isApprovedVoter === true);
      } catch (error) {
        if (!cancelled) {
          gooeyToast.error(
            error instanceof Error
              ? error.message
              : "Unable to load candidate applications.",
          );
        }
      } finally {
        if (!cancelled) setApplicationDataLoaded(true);
      }
    };

    void loadApplications();
    return () => {
      cancelled = true;
    };
  }, [electionId, isAdmin]);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timeout = setTimeout(update, 0);
    const interval = setInterval(update, 30_000);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  const hasStarted = now !== null && now >= new Date(startTime).getTime();
  const hasEnded = now !== null && now > new Date(endTime).getTime();
  const canEdit = isAdmin && !hasStarted;

  const candidateUserIds = new Set(
    [...candidates, ...pendingApplications].map(
      (candidate) => candidate.user_id,
    ),
  );
  const eligibleVoters = voters.filter(
    (v) => v.status === "approved" && !candidateUserIds.has(v.user_id),
  );

  const orderedPositions = Array.from(
    new Set(positions.map((p) => p.title)),
  ).sort((a, b) => Number(isPresident(b)) - Number(isPresident(a)));
  const positionTabs = ["All", ...orderedPositions];
  const canApply =
    applicationDataLoaded &&
    !isAdmin &&
    isApprovedVoter &&
    openPositions.length > 0 &&
    application?.status !== "pending" &&
    application?.status !== "approved";

  const filtered =
    selectedPosition === "All"
      ? candidates
      : candidates.filter((c) => c.position_title === selectedPosition);
  const orderedCandidates = [...filtered].sort(
    (a, b) =>
      Number(isPresident(b.position_title)) -
      Number(isPresident(a.position_title)),
  );

  const handleAddCandidate = async (payload: {
    email: string;
    position_id: string;
    department: string;
    manifesto: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(json.error || "Unable to add candidate.");
        return false;
      }

      const listRes = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates`,
      );
      if (listRes.ok) {
        const listJson = await listRes.json().catch(() => ({}));
        if (Array.isArray(listJson.candidates)) {
          setCandidates(listJson.candidates as CachedElectionCandidate[]);
        }
      }

      gooeyToast.success(json.message || "Candidate added successfully.");
      router.refresh();
      return true;
    } catch {
      gooeyToast.error("Network error while adding candidate.");
      return false;
    }
  };

  const handleRemoveCandidate = async (candidateId: string) => {
    if (deletingId) return;
    setDeletingId(candidateId);

    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates/${encodeURIComponent(candidateId)}`,
        { method: "DELETE" },
      );

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(json.error || "Unable to delete candidate.");
        return;
      }

      setCandidates((prev) => prev.filter((c) => c.id !== candidateId));
      gooeyToast.success(json.message || "Candidate deleted successfully.");
      router.refresh();
    } catch {
      gooeyToast.error("Network error while deleting candidate.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
              Candidates
            </h1>
            <span className="px-2.5 py-0.5 border border-border bg-card font-sans text-[11px] font-medium text-muted-foreground tabular-nums">
              {candidates.length}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground font-sans">
            {canEdit
              ? "Nominate approved voters and review contesting candidates."
              : "Registered contestants across positions."}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto shrink-0">
          {isAdmin && (
            <Link
              href={`/dashboard/elections/${encodeURIComponent(electionId)}/candidates/requests`}
              className="btn btn-secondary h-10 px-4 w-full sm:w-auto text-xs font-bold tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Candidate Requests</span>
              {pendingApplications.length > 0 && (
                <span className="px-1.5 py-0.5 border border-brand/30 bg-brand/10 text-brand text-[10px] tabular-nums">
                  {pendingApplications.length}
                </span>
              )}
            </Link>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="btn btn-primary h-10 px-4 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserAdd01Icon size={16} />
              <span>Add Candidate</span>
            </button>
          )}
          {canApply && (
            <Link
              href={`/dashboard/elections/${encodeURIComponent(electionId)}/candidates/apply`}
              className="btn btn-primary h-10 px-4 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center cursor-pointer"
            >
              Apply for a position
            </Link>
          )}
        </div>
      </div>

      {isAdmin && hasStarted && (
        <div className="px-4 py-3 border border-border bg-card text-xs font-sans text-muted-foreground flex items-center gap-2.5">
          <LockKeyIcon size={15} className="text-brand shrink-0" />
          <span>
            {hasEnded
              ? "This election has ended. Candidates can no longer be added."
              : "Voting has started. Candidate nominations are locked."}
          </span>
        </div>
      )}

      {positions.length > 0 && (
        <div className="flex justify-end">
          <div className="flex flex-wrap items-center gap-1 border border-border bg-muted/40 p-1 w-full sm:w-fit text-xs font-sans">
            {positionTabs.map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setSelectedPosition(pos)}
                className={`px-3 py-1.5 transition-colors cursor-pointer ${
                  selectedPosition === pos
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>
      )}

      {candidates.length === 0 ? (
        <div className="border border-border bg-card min-h-64 p-10 flex flex-col items-center justify-center text-center space-y-2">
          <div className="w-10 h-10 border border-border bg-muted/40 text-muted-foreground flex items-center justify-center">
            <UserIcon size={18} />
          </div>
          <p className="text-sm font-heading font-medium text-foreground">
            No candidates added yet
          </p>
          <p className="text-xs font-sans text-muted-foreground max-w-xs">
            {canEdit
              ? "Add your first candidate from the approved voters list."
              : "Contesting candidates will appear here once added by the administrator."}
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-border bg-card min-h-56 p-10 flex flex-col items-center justify-center text-center space-y-2">
          <p className="text-sm font-heading font-medium text-foreground">
            No candidates for {selectedPosition}
          </p>
          <button
            type="button"
            onClick={() => setSelectedPosition("All")}
            className="btn btn-secondary h-9 px-4 text-xs cursor-pointer"
          >
            Show All
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orderedCandidates.map((candidate) => (
            <article
              key={candidate.id}
              className="flex min-w-0 flex-col border border-border bg-card text-left"
            >
              <section className="flex min-w-0 items-start gap-3 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-border bg-muted/40 font-heading text-sm font-medium text-foreground">
                  {getInitials(candidate.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex max-w-full border border-border bg-muted/40 px-2 py-1 text-[10px] font-sans font-semibold uppercase tracking-wider text-foreground">
                      <span className="truncate">
                        {candidate.position_title}
                      </span>
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCandidate(candidate.id)}
                        disabled={deletingId === candidate.id}
                        className="flex h-8 w-8 shrink-0 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-status-rejected focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand disabled:opacity-50"
                        title="Remove candidate"
                        aria-label={`Remove ${candidate.name}`}
                      >
                        <Delete02Icon size={15} />
                      </button>
                    )}
                  </div>
                  <h3 className="mt-2 wrap-break-word font-heading text-base font-medium leading-tight text-foreground">
                    {candidate.name}
                  </h3>
                  <p className="mt-1 wrap-break-word text-xs text-muted-foreground">
                    {candidate.department}
                  </p>
                </div>
              </section>

              <section className="flex-1 border-t border-border px-5 py-4">
                <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Manifesto
                </h4>
                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed text-foreground">
                  {getManifestoPreview(candidate.manifesto)}
                </p>
              </section>
            </article>
          ))}
        </div>
      )}

      {canEdit && (
        <AddElectionCandidateModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          positions={positions}
          eligibleVoters={eligibleVoters}
          onAdd={handleAddCandidate}
        />
      )}
    </div>
  );
}
