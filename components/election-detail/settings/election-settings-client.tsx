"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import type {
  CachedElectionDetails,
  ElectionRole,
} from "@/server/types/election.types";

interface ElectionSettingsClientProps {
  election: CachedElectionDetails;
  role: ElectionRole;
  membershipStatus: "pending" | "approved" | "rejected" | null;
  phase: "Upcoming" | "Active" | "Concluded";
  canEdit: boolean;
}

const ROLE_LABELS: Record<ElectionRole, string> = {
  admin: "Administrator",
  voter: "Voter",
  candidate: "Candidate",
};

function toLocalDateTimeInput(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ElectionSettingsClient({
  election,
  role,
  membershipStatus,
  phase,
  canEdit,
}: ElectionSettingsClientProps) {
  const router = useRouter();
  const [title, setTitle] = useState(election.election_title);
  const [description, setDescription] = useState(
    election.election_description ?? "",
  );
  const [visibility, setVisibility] = useState(election.election_type);
  const [startTime, setStartTime] = useState(() =>
    toLocalDateTimeInput(election.start_time),
  );
  const [endTime, setEndTime] = useState(() =>
    toLocalDateTimeInput(election.end_time),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultsVisibility, setResultsVisibility] = useState<
    "REAL_TIME" | "POST_ELECTION"
  >(election.results_visibility ?? "POST_ELECTION");
  const [isSavingVisibility, setIsSavingVisibility] = useState(false);

  const initialStartTime = toLocalDateTimeInput(election.start_time);
  const initialEndTime = toLocalDateTimeInput(election.end_time);
  const hasChanges =
    title !== election.election_title ||
    description !== (election.election_description ?? "") ||
    visibility !== election.election_type ||
    startTime !== initialStartTime ||
    endTime !== initialEndTime;

  const resetForm = () => {
    setTitle(election.election_title);
    setDescription(election.election_description ?? "");
    setVisibility(election.election_type);
    setStartTime(initialStartTime);
    setEndTime(initialEndTime);
    setErrorMessage(null);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(election.election_code);
      gooeyToast.success("Election code copied.");
    } catch {
      gooeyToast.error("Unable to copy the election code.");
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit || isSaving) return;

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const startDate = new Date(election.start_time);
    const endDate = new Date(endTime);

    if (cleanTitle.length < 5 || cleanTitle.length > 255) {
      setErrorMessage("Title should be 5 to 255 characters long.");
      return;
    }
    if (cleanDescription.length < 10 || cleanDescription.length > 1000) {
      setErrorMessage("Description should be 10 to 1000 characters long.");
      return;
    }
    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate.getTime() <= startDate.getTime()
    ) {
      setErrorMessage(
        "Enter valid dates and ensure the end is after the start.",
      );
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const response = await fetch(
        `/api/election/${encodeURIComponent(election.election_id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: cleanTitle,
            description: cleanDescription,
            election_type: visibility,
            start_time: election.start_time,
            end_time: endDate.toISOString(),
          }),
        },
      );
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message = result.error || "Unable to update election settings.";
        setErrorMessage(message);
        gooeyToast.error(message);
        return;
      }

      gooeyToast.success(result.message || "Election settings updated.");
      router.refresh();
    } catch {
      const message = "Network error while updating election settings.";
      setErrorMessage(message);
      gooeyToast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleVisibilitySubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (role !== "admin" || isSavingVisibility) return;
    setIsSavingVisibility(true);

    try {
      const response = await fetch(
        `/api/election/${encodeURIComponent(election.election_id)}/results-visibility`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ results_visibility: resultsVisibility }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        gooeyToast.error(
          result.error || "Unable to update results visibility.",
        );
        return;
      }
      gooeyToast.success(result.message || "Results visibility updated.");
      router.refresh();
    } catch {
      gooeyToast.error("Network error while updating results visibility.");
    } finally {
      setIsSavingVisibility(false);
    }
  };

  const textInputClass = `text-input w-full text-sm ${
    canEdit ? "" : "cursor-default opacity-80"
  }`;

  return (
    <div className="space-y-6 text-left">
      <header className="flex flex-col gap-3 border-b-2 border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-medium tracking-tight text-foreground sm:text-3xl">
            Election settings
          </h1>
          <p className="mt-1 text-xs font-sans text-muted-foreground sm:text-sm">
            Review the election details, access rules, and schedule.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="border border-border bg-card px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-foreground">
            {phase}
          </span>
          <span className="border border-border bg-card px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Your role: {ROLE_LABELS[role]}
            {role === "voter" && membershipStatus === "pending"
              ? " · Pending"
              : ""}
          </span>
        </div>
      </header>

      {!canEdit && role === "admin" && (
        <p className="border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          Settings are locked because voting has started.
        </p>
      )}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <section className="border border-border bg-card">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <h2 className="font-heading text-base font-medium text-foreground">
              Election details
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The name and description members see for this election.
            </p>
          </div>
          <div className="grid gap-5 p-5 sm:p-6">
            <div className="space-y-1.5">
              <label
                htmlFor="election-settings-title"
                className="block text-xs font-medium text-foreground"
              >
                Election title
              </label>
              <input
                id="election-settings-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                readOnly={!canEdit}
                maxLength={255}
                className={textInputClass}
              />
              {canEdit && (
                <p className="text-right text-[10px] text-muted-foreground">
                  {title.length}/255
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="election-settings-description"
                className="block text-xs font-medium text-foreground"
              >
                Description
              </label>
              <textarea
                id="election-settings-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                readOnly={!canEdit}
                maxLength={1000}
                rows={4}
                className={`${textInputClass} resize-y p-3`}
              />
              {canEdit && (
                <p className="text-right text-[10px] text-muted-foreground">
                  {description.length}/1000
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="border border-border bg-card">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <h2 className="font-heading text-base font-medium text-foreground">
              Access
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Everyone joins with the election code and must meet the
              eligibility rule. Public joins are approved automatically; private
              join requests need admin approval.
            </p>
          </div>
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <div className="space-y-1.5">
              <label
                htmlFor="election-settings-visibility"
                className="block text-xs font-medium text-foreground"
              >
                Visibility
              </label>
              <select
                id="election-settings-visibility"
                value={visibility}
                onChange={(event) =>
                  setVisibility(event.target.value as "private" | "public")
                }
                disabled={!canEdit}
                className={`${textInputClass} h-10 bg-card`}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="election-settings-domain"
                className="block text-xs font-medium text-foreground"
              >
                Eligibility rule
              </label>
              <input
                id="election-settings-domain"
                value={
                  election.election_domain_label ||
                  "Configured eligibility rule"
                }
                readOnly
                className={`${textInputClass} bg-muted/40`}
              />
            </div>
            {role === "admin" && (
              <div className="space-y-1.5 sm:col-span-2">
                <span className="block text-xs font-medium text-foreground">
                  Election code
                </span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <code className="flex min-h-10 min-w-0 flex-1 items-center border border-border bg-muted/40 px-3 text-sm text-foreground">
                    {election.election_code}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="btn btn-secondary h-10 px-4 text-xs font-medium"
                  >
                    Copy code
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share this code with eligible participants. Public joins are
                  auto-approved; private joins require admin approval.
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="border border-border bg-card">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <h2 className="font-heading text-base font-medium text-foreground">
              Schedule
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The election schedule cannot be changed after voting begins.
            </p>
          </div>
          <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
            <div className="space-y-1.5">
              <label
                htmlFor="election-settings-start"
                className="block text-xs font-medium text-foreground"
              >
                Starts
              </label>
              <input
                id="election-settings-start"
                type="datetime-local"
                value={startTime}
                readOnly
                disabled
                className="text-input w-full text-sm h-10 bg-muted/40 cursor-not-allowed opacity-80"
              />
              <p className="text-[11px] text-muted-foreground">
                The start time cannot be changed after the election is created.
              </p>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="election-settings-end"
                className="block text-xs font-medium text-foreground"
              >
                Ends
              </label>
              <input
                id="election-settings-end"
                type="datetime-local"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                disabled={!canEdit}
                className={`${textInputClass} h-10`}
              />
            </div>
            {!canEdit && (
              <div className="text-xs text-muted-foreground sm:col-span-2">
                {formatDate(election.start_time)} —{" "}
                {formatDate(election.end_time)}
              </div>
            )}
          </div>
        </section>

        {errorMessage && (
          <p
            role="alert"
            className="border border-status-rejected/30 bg-status-rejected/10 px-4 py-3 text-xs text-status-rejected"
          >
            {errorMessage}
          </p>
        )}

        {canEdit && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {hasChanges && (
              <button
                type="button"
                onClick={resetForm}
                disabled={isSaving}
                className="btn btn-secondary h-10 px-4 text-xs font-medium disabled:opacity-50"
              >
                Discard changes
              </button>
            )}
            <button
              type="submit"
              disabled={!hasChanges || isSaving}
              className="btn btn-primary h-10 px-5 text-xs font-bold disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save settings"}
            </button>
          </div>
        )}
      </form>

      <section className="border border-border bg-card">
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <h2 className="font-heading text-base font-medium text-foreground">
            Results visibility
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose whether participants can see tallies while voting is open.
            Administrators can always view live results.
          </p>
        </div>
        <form
          onSubmit={handleVisibilitySubmit}
          className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:p-6"
        >
          <div className="space-y-1.5 flex-1">
            <label
              htmlFor="election-results-visibility"
              className="block text-xs font-medium text-foreground"
            >
              Tally access
            </label>
            {role === "admin" ? (
              <select
                id="election-results-visibility"
                value={resultsVisibility}
                onChange={(event) =>
                  setResultsVisibility(
                    event.target.value as "REAL_TIME" | "POST_ELECTION",
                  )
                }
                className="text-input h-10 w-full bg-card text-sm"
              >
                <option value="POST_ELECTION">Reveal after voting ends</option>
                <option value="REAL_TIME">Live tallies during voting</option>
              </select>
            ) : (
              <input
                id="election-results-visibility"
                value={
                  (election.results_visibility ?? "POST_ELECTION") ===
                  "REAL_TIME"
                    ? "Live tallies during voting"
                    : "Reveal after voting ends"
                }
                readOnly
                className="text-input h-10 w-full bg-muted/40 text-sm"
              />
            )}
          </div>
          {role === "admin" && (
            <button
              type="submit"
              disabled={
                isSavingVisibility ||
                resultsVisibility ===
                  (election.results_visibility ?? "POST_ELECTION")
              }
              className="btn btn-secondary h-10 px-4 text-xs font-medium disabled:opacity-50"
            >
              {isSavingVisibility ? "Saving..." : "Save visibility"}
            </button>
          )}
        </form>
      </section>

      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        Created {formatDate(election.created_at)}
      </p>
    </div>
  );
}
