"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import type {
  CachedElectionVoter,
  PositionItem,
} from "@/server/types/election.types";

interface AddCandidateFormProps {
  electionId: string;
  positions: PositionItem[];
  eligibleVoters: CachedElectionVoter[];
}

export function AddCandidateForm({
  electionId,
  positions,
  eligibleVoters,
}: AddCandidateFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(eligibleVoters[0]?.user_email ?? "");
  const [positionId, setPositionId] = useState(positions[0]?.id ?? "");
  const [department, setDepartment] = useState("");
  const [manifesto, setManifesto] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedEmail =
    email && eligibleVoters.some((v) => v.user_email === email)
      ? email
      : (eligibleVoters[0]?.user_email ?? "");
  const selectedPositionId =
    positionId && positions.some((p) => p.id === positionId)
      ? positionId
      : (positions[0]?.id ?? "");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!selectedEmail || !selectedPositionId) {
      gooeyToast.error("Please select an eligible voter and position.");
      return;
    }
    if (!department.trim() || !manifesto.trim()) {
      gooeyToast.error("Please provide department and manifesto.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/candidates`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: selectedEmail,
            position_id: selectedPositionId,
            department: department.trim(),
            manifesto: manifesto.trim(),
          }),
        },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(json.error || "Unable to add candidate.");
        return;
      }

      gooeyToast.success(json.message || "Candidate added successfully.");
      router.push(
        `/dashboard/elections/${encodeURIComponent(electionId)}/candidates`,
      );
      router.refresh();
    } catch {
      gooeyToast.error("Network error while adding candidate.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 text-left">
      <div className="flex items-center justify-between gap-4 border-b-2 border-border pb-4">
        <div>
          <Link
            href={`/dashboard/elections/${encodeURIComponent(electionId)}/candidates`}
            className="text-xs font-sans text-muted-foreground hover:text-foreground"
          >
            Back to candidates
          </Link>
          <h1 className="mt-3 text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
            Add Candidate
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-sans text-muted-foreground">
            Nominate an approved voter for a contested position.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 border border-border bg-card p-5 sm:p-7"
      >
        <div className="space-y-1.5">
          <label className="block text-xs font-sans font-medium text-foreground">
            Approved voter
          </label>
          {eligibleVoters.length === 0 ? (
            <p className="text-xs font-sans text-muted-foreground border border-border bg-muted/30 p-3">
              No eligible approved voters available to nominate.
            </p>
          ) : (
            <select
              value={selectedEmail}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              className="text-input h-10 w-full bg-card text-xs font-sans cursor-pointer"
              required
            >
              {eligibleVoters.map((voter) => (
                <option key={voter.user_id} value={voter.user_email}>
                  {voter.username} ({voter.user_email})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-sans font-medium text-foreground">
            Position
          </label>
          {positions.length === 0 ? (
            <p className="text-xs font-sans text-muted-foreground border border-border bg-muted/30 p-3">
              Create at least one position before adding candidates.
            </p>
          ) : (
            <select
              value={selectedPositionId}
              onChange={(e) => setPositionId(e.target.value)}
              disabled={isSubmitting}
              className="text-input h-10 w-full bg-card text-xs font-sans cursor-pointer"
              required
            >
              {positions.map((pos) => (
                <option key={pos.id} value={pos.id}>
                  {pos.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-sans font-medium text-foreground">
            Department / Unit
          </label>
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="e.g. Computer Science & Engineering"
            className="text-input h-10 w-full text-xs font-sans"
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-sans font-medium text-foreground">
            Manifesto
          </label>
          <textarea
            rows={5}
            value={manifesto}
            onChange={(e) => setManifesto(e.target.value)}
            placeholder="Key goals and campaign statement..."
            className="text-input w-full resize-y p-3 text-xs font-sans"
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-border pt-5">
          <Link
            href={`/dashboard/elections/${encodeURIComponent(electionId)}/candidates`}
            className="btn btn-secondary h-10 px-4 text-xs text-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={
              isSubmitting ||
              eligibleVoters.length === 0 ||
              positions.length === 0
            }
            className="btn btn-primary h-10 px-5 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? "Adding..." : "Add Candidate"}
          </button>
        </div>
      </form>
    </div>
  );
}
