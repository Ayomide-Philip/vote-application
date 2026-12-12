"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import type { CachedElectionCandidate } from "@/server/types/election.types";

interface CandidateRequestsClientProps {
  electionId: string;
  initialApplications: CachedElectionCandidate[];
  canReview: boolean;
}

export function CandidateRequestsClient({
  electionId,
  initialApplications,
  canReview,
}: CandidateRequestsClientProps) {
  const router = useRouter();
  const [applications, setApplications] = useState(initialApplications);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const handleReview = async (
    candidateId: string,
    status: "approved" | "rejected",
  ) => {
    if (reviewingId) return;
    setReviewingId(candidateId);

    try {
      const response = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates/${encodeURIComponent(candidateId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        gooeyToast.error(result.error || "Unable to review application.");
        return;
      }

      setApplications((current) =>
        current.filter((application) => application.id !== candidateId),
      );
      gooeyToast.success(result.message || `Application ${status}.`);
      router.refresh();
    } catch {
      gooeyToast.error("Network error while reviewing application.");
    } finally {
      setReviewingId(null);
    }
  };

  const candidatesHref = `/dashboard/elections/${encodeURIComponent(electionId)}/candidates`;

  return (
    <div className="space-y-6 text-left">
      <header className="flex flex-col gap-4 border-b-2 border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
            Candidate Requests
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-sans text-muted-foreground">
            Review voter applications for candidate positions.
          </p>
        </div>
        <Link
          href={candidatesHref}
          className="btn btn-secondary h-10 px-4 text-xs font-bold tracking-wider inline-flex items-center justify-center"
        >
          View candidates
        </Link>
      </header>

      {!canReview && (
        <p className="border border-border bg-card px-4 py-3 text-xs font-sans text-muted-foreground">
          Applications are locked because the election has started.
        </p>
      )}

      {applications.length === 0 ? (
        <div className="border border-dashed border-border bg-card/50 px-6 py-14 text-center">
          <p className="font-heading text-base font-medium text-foreground">
            No pending requests
          </p>
          <p className="mt-1 text-xs font-sans text-muted-foreground">
            New candidate applications will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border border border-border bg-card">
          {applications.map((application) => (
            <article
              key={application.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6"
            >
              <div className="min-w-0 space-y-2">
                <div>
                  <h2 className="text-sm font-heading font-semibold text-foreground">
                    {application.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {application.email
                      ? `${application.email} · ${application.department}`
                      : application.department}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  Applying for{" "}
                  <span className="font-medium text-foreground">
                    {application.position_title}
                  </span>
                </p>
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
                  {application.manifesto}
                </p>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => handleReview(application.id, "rejected")}
                  disabled={!canReview || reviewingId !== null}
                  className="btn btn-secondary h-9 px-3 text-xs text-status-rejected disabled:opacity-50"
                >
                  {reviewingId === application.id ? "Saving..." : "Reject"}
                </button>
                <button
                  type="button"
                  onClick={() => handleReview(application.id, "approved")}
                  disabled={!canReview || reviewingId !== null}
                  className="btn btn-primary h-9 px-3 text-xs disabled:opacity-50"
                >
                  {reviewingId === application.id ? "Saving..." : "Approve"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
