"use client";

import { useState } from "react";
import { gooeyToast } from "goey-toast";
import { Add01Icon, Cancel01Icon } from "hugeicons-react";
import type {
  CachedElectionVoter,
  PositionItem,
} from "@/server/types/election.types";

interface AddElectionCandidateModalProps {
  isOpen: boolean;
  onClose: () => void;
  positions: PositionItem[];
  eligibleVoters: CachedElectionVoter[];
  onAdd: (payload: {
    email: string;
    position_id: string;
    department: string;
    manifesto: string;
  }) => Promise<boolean>;
}

export function AddElectionCandidateModal({
  isOpen,
  onClose,
  positions,
  eligibleVoters,
  onAdd,
}: AddElectionCandidateModalProps) {
  const [email, setEmail] = useState(eligibleVoters[0]?.user_email ?? "");
  const [positionId, setPositionId] = useState(positions[0]?.id ?? "");
  const [department, setDepartment] = useState("");
  const [manifesto, setManifesto] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const selectedEmail =
    email && eligibleVoters.some((v) => v.user_email === email)
      ? email
      : (eligibleVoters[0]?.user_email ?? "");
  const selectedPositionId =
    positionId && positions.some((p) => p.id === positionId)
      ? positionId
      : (positions[0]?.id ?? "");

  const handleSubmit = async (e: React.FormEvent) => {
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
      const ok = await onAdd({
        email: selectedEmail,
        position_id: selectedPositionId,
        department: department.trim(),
        manifesto: manifesto.trim(),
      });
      if (ok) {
        setDepartment("");
        setManifesto("");
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md bg-card border-2 border-border p-6 sm:p-8 relative text-left shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute top-4 right-4 p-1.5 text-muted-foreground hover:text-foreground border border-transparent hover:border-border transition-colors cursor-pointer disabled:opacity-50"
          aria-label="Close"
        >
          <Cancel01Icon size={18} />
        </button>

        <div className="space-y-1.5 mb-6">
          <span className="text-[10px] font-sans font-bold uppercase tracking-widest text-brand">
            Contestant Profile
          </span>
          <h2 className="text-xl font-heading font-medium text-foreground">
            Add New Candidate
          </h2>
          <p className="text-xs font-sans text-muted-foreground">
            Nominate an approved voter for a contested position.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-sans font-medium text-foreground block">
              Approved Voter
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
                className="text-input h-10 text-xs font-sans w-full bg-card cursor-pointer"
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
            <label className="text-xs font-sans font-medium text-foreground block">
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
                className="text-input h-10 text-xs font-sans w-full bg-card cursor-pointer"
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
            <label className="text-xs font-sans font-medium text-foreground block">
              Department / Unit
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science & Engineering"
              className="text-input h-10 text-xs font-sans w-full"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-sans font-medium text-foreground block">
              Manifesto
            </label>
            <textarea
              rows={3}
              value={manifesto}
              onChange={(e) => setManifesto(e.target.value)}
              placeholder="Key goals and campaign statement..."
              className="text-input p-3 text-xs font-sans w-full resize-none"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn btn-secondary h-10 px-4 text-xs cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                eligibleVoters.length === 0 ||
                positions.length === 0
              }
              className="btn btn-primary h-10 px-5 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Add01Icon size={14} />
              <span>{isSubmitting ? "Adding..." : "Add Candidate"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
