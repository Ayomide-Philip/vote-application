"use client";

import { useEffect, useState } from "react";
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
  const [isApplicationFormOpen, setIsApplicationFormOpen] = useState(false);
  const [applicationPositionId, setApplicationPositionId] = useState("");
  const [applicationDepartment, setApplicationDepartment] = useState("");
  const [applicationManifesto, setApplicationManifesto] = useState("");
  const [isSubmittingApplication, setIsSubmittingApplication] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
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
        setApplicationPositionId(json.openPositions?.[0]?.id ?? "");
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

  const positionTabs = [
    "All",
    ...Array.from(new Set(positions.map((p) => p.title))),
  ];

  const filtered =
    selectedPosition === "All"
      ? candidates
      : candidates.filter((c) => c.position_title === selectedPosition);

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

  const handleSubmitApplication = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (isSubmittingApplication) return;

    setIsSubmittingApplication(true);
    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates/applications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            position_id: applicationPositionId,
            department: applicationDepartment.trim(),
            manifesto: applicationManifesto.trim(),
          }),
        },
      );

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(
          json.error || "Unable to submit candidate application.",
        );
        return;
      }

      setApplication(json.application ?? null);
      setIsApplicationFormOpen(false);
      setApplicationDepartment("");
      setApplicationManifesto("");
      gooeyToast.success(json.message || "Application submitted for review.");
    } catch {
      gooeyToast.error("Network error while submitting your application.");
    } finally {
      setIsSubmittingApplication(false);
    }
  };

  const handleReviewApplication = async (
    candidateId: string,
    status: "approved" | "rejected",
  ) => {
    if (reviewingId) return;
    setReviewingId(candidateId);

    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates/${encodeURIComponent(candidateId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(json.error || "Unable to review application.");
        return;
      }

      const reviewedApplication = pendingApplications.find(
        (candidate) => candidate.id === candidateId,
      );
      if (status === "approved" && reviewedApplication) {
        setCandidates((prev) => [
          ...prev,
          { ...reviewedApplication, status: "approved" },
        ]);
      }
      setPendingApplications((prev) =>
        prev.filter((candidate) => candidate.id !== candidateId),
      );
      gooeyToast.success(json.message || `Candidate application ${status}.`);
      router.refresh();
    } catch {
      gooeyToast.error("Network error while reviewing application.");
    } finally {
      setReviewingId(null);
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

        {canEdit && (
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="btn btn-primary h-10 px-4 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <UserAdd01Icon size={16} />
            <span>Add Candidate</span>
          </button>
        )}
      </div>

      {!isAdmin && (
        <section className="border border-border bg-card p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-heading font-semibold text-foreground">
                Apply to be a candidate
              </h2>
              <p className="mt-1 text-xs font-sans text-muted-foreground">
                Applications are available only for positions accepting requests
                now.
              </p>
            </div>
            {isApprovedVoter &&
              application?.status !== "pending" &&
              application?.status !== "approved" &&
              openPositions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsApplicationFormOpen((open) => !open)}
                  className="btn btn-primary h-9 px-4 text-xs font-bold cursor-pointer shrink-0"
                >
                  {isApplicationFormOpen ? "Close application" : "Apply"}
                </button>
              )}
          </div>

          {application?.status === "pending" && (
            <p className="border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
              Your application for {application.position_title} is awaiting
              administrator review.
            </p>
          )}
          {application?.status === "approved" && (
            <p className="border border-status-confirmed/30 bg-status-confirmed/10 px-3 py-2 text-xs text-status-confirmed">
              Your application for {application.position_title} was approved.
            </p>
          )}
          {application?.status === "rejected" && (
            <p className="border border-status-rejected/30 bg-status-rejected/10 px-3 py-2 text-xs text-status-rejected">
              Your application for {application.position_title} was rejected.
              You may apply again while another application window is open.
            </p>
          )}
          {!applicationDataLoaded && (
            <p className="text-xs text-muted-foreground">
              Checking application availability...
            </p>
          )}
          {applicationDataLoaded && !isApprovedVoter && (
            <p className="text-xs text-muted-foreground">
              You must be an approved voter to apply for a candidate position.
            </p>
          )}
          {applicationDataLoaded &&
            isApprovedVoter &&
            !application &&
            openPositions.length === 0 && (
              <p className="text-xs text-muted-foreground">
                There are no positions accepting applications right now.
              </p>
            )}

          {isApplicationFormOpen && (
            <form
              onSubmit={handleSubmitApplication}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border pt-4"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="candidate-application-position"
                  className="block text-xs font-sans font-medium text-foreground"
                >
                  Position
                </label>
                <select
                  id="candidate-application-position"
                  value={applicationPositionId}
                  onChange={(event) =>
                    setApplicationPositionId(event.target.value)
                  }
                  className="text-input h-10 w-full bg-card text-xs font-sans"
                  disabled={isSubmittingApplication}
                  required
                >
                  {openPositions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="candidate-application-department"
                  className="block text-xs font-sans font-medium text-foreground"
                >
                  Department / Unit
                </label>
                <input
                  id="candidate-application-department"
                  value={applicationDepartment}
                  onChange={(event) =>
                    setApplicationDepartment(event.target.value)
                  }
                  className="text-input h-10 w-full text-xs font-sans"
                  disabled={isSubmittingApplication}
                  required
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="candidate-application-manifesto"
                  className="block text-xs font-sans font-medium text-foreground"
                >
                  Manifesto
                </label>
                <textarea
                  id="candidate-application-manifesto"
                  value={applicationManifesto}
                  onChange={(event) =>
                    setApplicationManifesto(event.target.value)
                  }
                  rows={4}
                  className="text-input w-full resize-y p-3 text-xs font-sans"
                  disabled={isSubmittingApplication}
                  required
                />
              </div>
              <div className="flex justify-end sm:col-span-2">
                <button
                  type="submit"
                  disabled={isSubmittingApplication || !applicationPositionId}
                  className="btn btn-primary h-9 px-4 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingApplication
                    ? "Submitting..."
                    : "Submit application"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {isAdmin && pendingApplications.length > 0 && (
        <section className="border border-border bg-card">
          <div className="border-b border-border bg-muted/20 px-5 py-3.5">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-foreground">
              Candidate applications ({pendingApplications.length})
            </h2>
          </div>
          <div className="divide-y divide-border/60">
            {pendingApplications.map((candidate) => (
              <article
                key={candidate.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-foreground">
                    {candidate.name}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      for {candidate.position_title}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {candidate.email} · {candidate.department}
                  </p>
                  <p className="whitespace-pre-wrap text-xs text-muted-foreground">
                    {candidate.manifesto}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleReviewApplication(candidate.id, "rejected")
                    }
                    disabled={reviewingId !== null || !canEdit}
                    className="btn btn-secondary h-9 px-3 text-xs text-status-rejected disabled:opacity-50"
                  >
                    {reviewingId === candidate.id ? "Saving..." : "Reject"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleReviewApplication(candidate.id, "approved")
                    }
                    disabled={reviewingId !== null || !canEdit}
                    className="btn btn-primary h-9 px-3 text-xs disabled:opacity-50"
                  >
                    {reviewingId === candidate.id ? "Saving..." : "Approve"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((candidate) => (
            <div
              key={candidate.id}
              className="bg-card border border-border overflow-hidden flex flex-col justify-between text-left"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-11 h-11 border bg-muted/40 border-border text-brand flex items-center justify-center font-heading font-bold text-xs shrink-0">
                    {getInitials(candidate.name)}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-muted/60 border border-border text-[10px] font-sans font-semibold uppercase tracking-wider text-foreground">
                      {candidate.position_title}
                    </span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCandidate(candidate.id)}
                        disabled={deletingId === candidate.id}
                        className="p-1.5 text-muted-foreground hover:text-status-rejected border border-transparent hover:border-border transition-colors cursor-pointer disabled:opacity-50"
                        title="Remove candidate"
                        aria-label={`Remove ${candidate.name}`}
                      >
                        <Delete02Icon size={15} />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-heading font-semibold text-foreground">
                    {candidate.name}
                  </h3>
                  <p className="text-xs text-muted-foreground font-sans mt-0.5">
                    {candidate.department}
                  </p>
                </div>

                <p className="text-xs text-muted-foreground font-sans line-clamp-3 leading-relaxed">
                  &ldquo;{candidate.manifesto}&rdquo;
                </p>
              </div>

              <div className="px-6 py-3 border-t border-border/60 bg-muted/10 text-[11px] font-sans text-muted-foreground truncate">
                {candidate.email}
              </div>
            </div>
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
