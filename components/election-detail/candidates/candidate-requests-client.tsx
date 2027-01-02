"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Search01Icon,
} from "hugeicons-react";
import type { CachedElectionCandidate } from "@/server/types/election.types";

interface CandidateRequestsClientProps {
  electionId: string;
  initialApplications: CachedElectionCandidate[];
  canReview: boolean;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function CandidateRequestsClient({
  electionId,
  initialApplications,
  canReview,
}: CandidateRequestsClientProps) {
  const router = useRouter();
  const [applications, setApplications] = useState(initialApplications);
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<{
    id: string;
    status: "approved" | "rejected";
  } | null>(null);

  const handleReview = async (
    candidateId: string,
    status: "approved" | "rejected",
  ) => {
    if (reviewing) return;
    setReviewing({ id: candidateId, status });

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
      setReviewing(null);
    }
  };

  const candidatesHref = `/dashboard/elections/${encodeURIComponent(electionId)}/candidates`;
  const query = search.trim().toLowerCase();
  const filtered = query
    ? applications.filter((application) =>
        [
          application.name,
          application.email ?? "",
          application.position_title,
          application.department,
          application.manifesto,
        ].some((field) => field.toLowerCase().includes(query)),
      )
    : applications;

  return (
    <div className="space-y-6 text-left">
      <header className="flex flex-col gap-4 border-b-2 border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href={candidatesHref}
            className="text-xs font-sans text-muted-foreground hover:text-foreground"
          >
            Back to candidates
          </Link>
          <h1 className="mt-3 text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
            Candidate Requests
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-sans text-muted-foreground">
            Review voter applications for candidate positions.
          </p>
        </div>
        <div className="text-input h-10 px-3 w-full sm:max-w-xs flex items-center gap-2.5 focus-within:border-brand">
          <Search01Icon
            size={15}
            className="text-muted-foreground shrink-0 pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search requests..."
            aria-label="Search candidate requests"
            className="bg-transparent border-0 outline-none text-xs font-sans text-foreground placeholder:text-muted-foreground flex-1 min-w-0"
          />
        </div>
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
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="border border-border bg-card px-6 py-12 text-center">
              <p className="font-heading text-sm font-medium text-foreground">
                No requests match &ldquo;{search.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-3 text-xs font-sans font-medium text-brand hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] font-sans text-muted-foreground sm:hidden">
                Swipe horizontally to see all columns.
              </p>
              <div className="overflow-x-auto border border-border bg-card">
                <table className="w-full min-w-160 text-left text-xs font-sans">
                  <thead>
                    <tr className="border-b-2 border-border bg-muted/40 font-heading text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="px-4 py-3">Candidate</th>
                      <th className="px-4 py-3">Position</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Manifesto</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((application) => {
                      const isSaving = reviewing?.id === application.id;
                      const isDisabled = !canReview || reviewing !== null;
                      const isExpanded = expandedId === application.id;
                      const longManifesto = application.manifesto.length > 90;
                      return (
                        <tr
                          key={application.id}
                          className="hover:bg-muted/20 align-top"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 shrink-0 border border-border bg-muted/40 text-foreground font-heading font-bold text-xs flex items-center justify-center overflow-hidden">
                                {application.image_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={application.image_url}
                                    alt={application.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  getInitials(application.name)
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-heading font-semibold text-sm text-foreground wrap-break-word">
                                  {application.name}
                                </p>
                                {application.email && (
                                  <p className="mt-0.5 text-[11px] text-muted-foreground wrap-break-word">
                                    {application.email}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex border border-border bg-muted/40 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground">
                              {application.position_title}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-muted-foreground wrap-break-word">
                            {application.department}
                          </td>
                          <td className="px-4 py-3.5 max-w-65">
                            <p
                              className={`whitespace-pre-wrap wrap-break-word text-foreground ${isExpanded ? "" : "line-clamp-2"}`}
                            >
                              {application.manifesto}
                            </p>
                            {longManifesto && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedId(
                                    isExpanded ? null : application.id,
                                  )
                                }
                                className="mt-1 text-[11px] font-medium text-brand hover:underline cursor-pointer"
                              >
                                {isExpanded ? "Show less" : "Read more"}
                              </button>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleReview(application.id, "rejected")
                                }
                                disabled={isDisabled || isSaving}
                                title={
                                  isSaving && reviewing?.status === "rejected"
                                    ? "Rejecting..."
                                    : `Reject ${application.name}`
                                }
                                aria-label={`Reject ${application.name}`}
                                className="flex h-8 w-8 items-center justify-center border border-border bg-card text-status-rejected transition-colors hover:bg-status-rejected/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand cursor-pointer disabled:opacity-50"
                              >
                                {isSaving &&
                                reviewing?.status === "rejected" ? (
                                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <Cancel01Icon size={16} />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleReview(application.id, "approved")
                                }
                                disabled={isDisabled || isSaving}
                                title={
                                  isSaving && reviewing?.status === "approved"
                                    ? "Approving..."
                                    : `Approve ${application.name}`
                                }
                                aria-label={`Approve ${application.name}`}
                                className="flex h-8 w-8 items-center justify-center border border-brand/30 bg-brand/10 text-brand transition-colors hover:bg-brand/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand cursor-pointer disabled:opacity-50"
                              >
                                {isSaving &&
                                reviewing?.status === "approved" ? (
                                  <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <CheckmarkCircle02Icon size={16} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
