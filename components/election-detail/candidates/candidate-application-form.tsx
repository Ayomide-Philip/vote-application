"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import { CheckmarkCircle02Icon } from "hugeicons-react";
import type {
  CandidateApplicationPosition,
  CachedElectionCandidate,
} from "@/server/types/election.types";

interface CandidateApplicationFormProps {
  electionId: string;
}

export function CandidateApplicationForm({
  electionId,
}: CandidateApplicationFormProps) {
  const router = useRouter();
  const [openPositions, setOpenPositions] = useState<
    CandidateApplicationPosition[]
  >([]);
  const [application, setApplication] =
    useState<CachedElectionCandidate | null>(null);
  const [isApprovedVoter, setIsApprovedVoter] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [positionId, setPositionId] = useState("");
  const [department, setDepartment] = useState("");
  const [manifesto, setManifesto] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadApplicationInfo = async () => {
      try {
        const response = await fetch(
          `/api/election/${encodeURIComponent(electionId)}/candidates/applications`,
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load application details.",
          );
        }

        if (cancelled) return;
        const positions: CandidateApplicationPosition[] = Array.isArray(
          result.openPositions,
        )
          ? result.openPositions
          : [];
        setOpenPositions(positions);
        setPositionId(positions[0]?.id ?? "");
        setApplication(result.application ?? null);
        setIsApprovedVoter(result.isApprovedVoter === true);
      } catch (error) {
        if (!cancelled) {
          gooeyToast.error(
            error instanceof Error
              ? error.message
              : "Unable to load application details.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadApplicationInfo();
    return () => {
      cancelled = true;
    };
  }, [electionId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates/applications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            position_id: positionId,
            department: department.trim(),
            manifesto: manifesto.trim(),
          }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        gooeyToast.error(result.error || "Unable to submit application.");
        return;
      }

      setApplication(result.application ?? null);
      router.refresh();
    } catch {
      gooeyToast.error("Network error while submitting your application.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const backHref = `/dashboard/elections/${encodeURIComponent(electionId)}/candidates`;

  if (application?.status === "pending" || application?.status === "approved") {
    const isApproved = application.status === "approved";
    return (
      <div className="w-full max-w-md mx-auto px-4 py-12 sm:py-20 flex flex-col items-center">
        <div className="w-full bg-card border-2 border-border p-6 sm:p-8 text-center">
          <div
            className={`mx-auto w-11 h-11 flex items-center justify-center border ${
              isApproved
                ? "border-status-confirmed/30 bg-status-confirmed/10 text-status-confirmed"
                : "border-brand/30 bg-brand/10 text-brand"
            }`}
          >
            <CheckmarkCircle02Icon size={22} />
          </div>
          <h1 className="mt-5 text-2xl font-heading font-medium tracking-tight text-foreground">
            {isApproved ? "Application approved" : "Application submitted"}
          </h1>
          <p className="mt-2 text-xs sm:text-sm font-sans text-muted-foreground leading-relaxed">
            {isApproved
              ? `You are now listed as a candidate for ${application.position_title}.`
              : `Your application for ${application.position_title} is awaiting administrator review.`}
          </p>
          <div className="mt-6 pt-5 border-t border-border/60">
            <Link
              href={backHref}
              className="text-xs font-sans font-medium text-brand hover:underline"
            >
              Back to candidates
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 text-left">
      <header className="border-b-2 border-border pb-4">
        <Link
          href={backHref}
          className="text-xs font-sans text-muted-foreground hover:text-foreground"
        >
          Back to candidates
        </Link>
        <h1 className="mt-3 text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
          Candidate application
        </h1>
        <p className="mt-1 text-xs sm:text-sm font-sans text-muted-foreground">
          Apply for one position currently accepting applications.
        </p>
      </header>

      {isLoading ? (
        <div className="h-48 animate-pulse border border-border bg-card" />
      ) : !isApprovedVoter ? (
        <div className="border border-border bg-card p-5 text-sm text-muted-foreground">
          Only approved voters can apply to be a candidate.
        </div>
      ) : openPositions.length === 0 ? (
        <div className="border border-border bg-card p-5 text-sm text-muted-foreground">
          There are no positions accepting applications right now.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 border border-border bg-card p-5 sm:p-7"
        >
          {application?.status === "rejected" && (
            <p className="border border-status-rejected/30 bg-status-rejected/10 px-3 py-2 text-xs text-status-rejected">
              Your previous application was rejected. You can submit a new one
              while applications are open.
            </p>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="candidate-application-position"
              className="block text-xs font-sans font-medium text-foreground"
            >
              Position
            </label>
            <select
              id="candidate-application-position"
              value={positionId}
              onChange={(event) => setPositionId(event.target.value)}
              className="text-input h-10 w-full bg-card text-xs font-sans"
              disabled={isSubmitting}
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
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className="text-input h-10 w-full text-xs font-sans"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="candidate-application-manifesto"
              className="block text-xs font-sans font-medium text-foreground"
            >
              Manifesto
            </label>
            <textarea
              id="candidate-application-manifesto"
              value={manifesto}
              onChange={(event) => setManifesto(event.target.value)}
              rows={5}
              className="text-input w-full resize-y p-3 text-xs font-sans"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !positionId}
              className="btn btn-primary h-10 px-5 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Submit application"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
