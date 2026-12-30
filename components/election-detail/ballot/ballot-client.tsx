"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import {
  CheckmarkCircle02Icon,
  Copy01Icon,
  Shield01Icon,
} from "hugeicons-react";

interface BallotCandidate {
  id: string;
  name: string;
  image_url: string | null;
  department: string;
  manifesto: string;
}

interface BallotPosition {
  id: string;
  title: string;
  description: string;
  display_order: number;
  mode: "single" | "multiple";
  max_selections: number;
  candidates: BallotCandidate[];
}

interface BallotData {
  election: {
    start_time: string;
    end_time: string;
    is_open: boolean;
  };
  can_vote: boolean;
  already_voted: boolean;
  reason: string | null;
  positions: BallotPosition[];
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function BallotClient({ electionId }: { electionId: string }) {
  const router = useRouter();
  const [ballot, setBallot] = useState<BallotData | null>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [receiptCode, setReceiptCode] = useState<string | null>(null);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    async function fetchBallot() {
      try {
        const response = await fetch(
          `/api/election/${encodeURIComponent(electionId)}/ballot`,
          { cache: "no-store" },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.error || "Unable to load the ballot.");
        }

        if (isCurrent) {
          setBallot(result as BallotData);
          setSelections({});
          setLoadError(null);
        }
      } catch (error) {
        if (isCurrent) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load the ballot.",
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    void fetchBallot();
    return () => {
      isCurrent = false;
    };
  }, [electionId, reloadCount]);

  const toggleCandidate = (position: BallotPosition, candidateId: string) => {
    if (!ballot?.can_vote || isSubmitting) return;

    setSelections((current) => {
      const currentSelection = current[position.id] ?? [];
      if (position.mode === "single") {
        return {
          ...current,
          [position.id]:
            currentSelection[0] === candidateId ? [] : [candidateId],
        };
      }

      if (currentSelection.includes(candidateId)) {
        return {
          ...current,
          [position.id]: currentSelection.filter((id) => id !== candidateId),
        };
      }
      if (currentSelection.length >= position.max_selections) return current;

      return {
        ...current,
        [position.id]: [...currentSelection, candidateId],
      };
    });
  };

  const totalSelections = Object.values(selections).reduce(
    (total, selected) => total + selected.length,
    0,
  );

  const submitBallot = async () => {
    if (!ballot?.can_vote || isSubmitting || totalSelections === 0) return;

    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/ballot`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            selections: ballot.positions
              .filter((position) => (selections[position.id] ?? []).length > 0)
              .map((position) => ({
                position_id: position.id,
                candidate_ids: selections[position.id],
              })),
          }),
        },
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || "Unable to submit your ballot.");
      }

      setBallot((current) =>
        current
          ? {
              ...current,
              can_vote: false,
              already_voted: true,
              reason: "Your ballot has been recorded.",
            }
          : current,
      );
      setSelections({});
      setReceiptCode(
        typeof result.receipt_code === "string" ? result.receipt_code : null,
      );
      gooeyToast.success(result.message || "Your ballot was recorded.");
      router.refresh();
    } catch (error) {
      gooeyToast.error(
        error instanceof Error
          ? error.message
          : "Unable to submit your ballot.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-20 animate-pulse border border-border bg-card" />
        {[0, 1].map((item) => (
          <div
            key={item}
            className="h-64 animate-pulse border border-border bg-card"
          />
        ))}
      </div>
    );
  }

  if (loadError || !ballot) {
    return (
      <div className="space-y-3 border border-border bg-card p-6">
        <p role="alert" className="text-sm text-status-rejected">
          {loadError || "Ballot data is unavailable."}
        </p>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setLoadError(null);
            setReloadCount((count) => count + 1);
          }}
          className="btn btn-secondary h-9 px-4 text-xs"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      <header className="flex flex-col gap-4 border-b-2 border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-medium tracking-tight text-foreground sm:text-3xl">
            Ballot
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Choose candidates by position. You can skip positions, but select at
            least one candidate to submit.
          </p>
        </div>
      </header>

      {ballot.reason && (
        <div
          className={`flex items-center gap-2 border px-4 py-3 text-xs ${
            ballot.already_voted
              ? "border-status-confirmed/30 bg-status-confirmed/10 text-status-confirmed"
              : "border-border bg-card text-muted-foreground"
          }`}
          role="status"
        >
          {ballot.already_voted && (
            <CheckmarkCircle02Icon size={16} className="shrink-0" />
          )}
          <span>
            {ballot.reason}
            {!ballot.election.is_open &&
              !ballot.already_voted &&
              ` Voting window: ${formatDate(ballot.election.start_time)} – ${formatDate(ballot.election.end_time)}.`}
          </span>
        </div>
      )}

      {receiptCode && (
        <section className="receipt-card border-status-confirmed/40" aria-live="polite">
          <div className="receipt-header">
            <span className="receipt-title flex items-center gap-2">
              <CheckmarkCircle02Icon size={18} className="text-status-confirmed" />
              Certified voting receipt
            </span>
            <span className="badge badge-confirmed">
              <span className="badge-dot" />
              Recorded
            </span>
          </div>

          <p className="text-xs text-muted-foreground mb-3">
            Save this code now. For your privacy, only its hash is stored, so it
            cannot be shown again.
          </p>

          <div className="flex items-center justify-between gap-3 border border-border bg-muted/40 px-3 py-2.5">
            <code className="font-mono text-base font-semibold tracking-widest text-brand">
              {receiptCode}
            </code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(receiptCode);
                  setCopiedReceipt(true);
                  gooeyToast.success("Receipt code copied.");
                } catch {
                  gooeyToast.error("Unable to copy the receipt code.");
                }
              }}
              className="btn btn-secondary h-8 px-3 text-[11px] flex items-center gap-1.5"
            >
              <Copy01Icon size={13} />
              <span>{copiedReceipt ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <div className="mt-4 flex items-start gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <Shield01Icon size={15} className="mt-0.5 shrink-0 text-brand" />
            <p>
              Your identity is not linked to your choices.{" "}
              <Link
                href="/verify"
                className="text-brand underline underline-offset-2"
              >
                Verify this receipt
              </Link>{" "}
              any time to confirm your ballot was recorded.
            </p>
          </div>
        </section>
      )}

      {ballot.positions.length === 0 ? (
        <div className="border border-border bg-card p-8 text-center">
          <h2 className="font-heading text-base font-medium text-foreground">
            No positions on this ballot
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            The election administrator has not configured any positions.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {ballot.positions.map((position) => (
            <section
              key={position.id}
              className="border border-border bg-card"
              aria-labelledby={`position-${position.id}`}
            >
              <header className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <h2
                    id={`position-${position.id}`}
                    className="mt-1 font-heading text-lg font-medium text-foreground"
                  >
                    {position.title}
                  </h2>
                  {position.description && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {position.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <p className="text-xs text-muted-foreground">
                    {position.mode === "single"
                      ? "Choose one"
                      : `Choose up to ${position.max_selections}`}
                    {ballot.can_vote && " · You may abstain"}
                  </p>
                  {ballot.can_vote &&
                    (selections[position.id] ?? []).length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSelections((current) => ({
                            ...current,
                            [position.id]: [],
                          }))
                        }
                        className="shrink-0 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      >
                        Clear choice
                      </button>
                    )}
                </div>
              </header>

              {position.candidates.length === 0 ? (
                <p className="p-5 text-xs text-muted-foreground">
                  No approved candidates are available for this position.
                </p>
              ) : (
                <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
                  {position.candidates.map((candidate) => {
                    const selected = (selections[position.id] ?? []).includes(
                      candidate.id,
                    );
                    const limitReached =
                      position.mode === "multiple" &&
                      (selections[position.id] ?? []).length >=
                        position.max_selections;
                    const disabled =
                      !ballot.can_vote ||
                      isSubmitting ||
                      (!selected && limitReached);
                    const inputId = `${position.id}-${candidate.id}`;

                    return (
                      <label
                        key={candidate.id}
                        htmlFor={inputId}
                        className={`flex cursor-pointer gap-3 border p-4 transition-colors focus-within:ring-1 focus-within:ring-brand ${
                          selected
                            ? "border-brand bg-brand/5"
                            : "border-border hover:border-muted-foreground"
                        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
                      >
                        <input
                          id={inputId}
                          type={
                            position.mode === "single" ? "radio" : "checkbox"
                          }
                          name={`position-${position.id}`}
                          checked={selected}
                          disabled={disabled}
                          onChange={() =>
                            toggleCandidate(position, candidate.id)
                          }
                          aria-label={`${candidate.name}, ${candidate.department}`}
                          className="mt-1 accent-brand"
                        />
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-border bg-muted/40 font-heading text-xs font-medium text-foreground">
                          {getInitials(candidate.name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block wrap-break-word font-heading text-sm font-medium text-foreground">
                            {candidate.name}
                          </span>
                          <span className="mt-0.5 block wrap-break-word text-xs text-muted-foreground">
                            {candidate.department}
                          </span>
                          {candidate.manifesto && (
                            <span className="mt-2 line-clamp-3 block whitespace-pre-wrap wrap-break-word text-xs leading-relaxed text-foreground">
                              {candidate.manifesto}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {ballot.can_vote && (
        <footer className="sticky bottom-3 flex flex-col gap-3 border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {totalSelections} candidate{totalSelections === 1 ? "" : "s"}{" "}
            selected · You cannot change your ballot after submitting.
          </p>
          <button
            type="button"
            onClick={() => void submitBallot()}
            disabled={totalSelections === 0 || isSubmitting}
            className="btn btn-primary h-10 px-5 text-xs font-bold tracking-wider disabled:opacity-50"
          >
            {isSubmitting ? "Submitting..." : "Submit secret ballot"}
          </button>
        </footer>
      )}
    </div>
  );
}
