"use client";

import { useState } from "react";
import { gooeyToast } from "goey-toast";
import { Add01Icon, Cancel01Icon } from "hugeicons-react";

export type PositionMode = "single" | "multiple";

interface AddPositionModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTitles: string[];
  onAdd: (position: {
    title: string;
    description: string;
    mode: PositionMode;
    max_selections: number;
  }) => Promise<boolean>;
}

export function AddPositionModal({
  isOpen,
  onClose,
  existingTitles,
  onAdd,
}: AddPositionModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<PositionMode>("single");
  const [maxSelections, setMaxSelections] = useState(2);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 100) {
      gooeyToast.error("Title must be between 3 and 100 characters.");
      return;
    }

    if (
      existingTitles.some(
        (existing) => existing.toLowerCase() === cleanTitle.toLowerCase(),
      )
    ) {
      gooeyToast.error("Position already exists.");
      return;
    }

    if (!cleanDescription || cleanDescription.length > 255) {
      gooeyToast.error("Description must be between 1 and 255 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const ok = await onAdd({
        title: cleanTitle,
        description: cleanDescription,
        mode,
        max_selections: mode === "single" ? 1 : maxSelections,
      });
      if (ok) {
        setTitle("");
        setDescription("");
        setMode("single");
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
            Ballot Office
          </span>
          <h2 className="text-xl font-heading font-medium text-foreground">
            Add New Position
          </h2>
          <p className="text-xs font-sans text-muted-foreground">
            Order is assigned automatically. You can drag cards to reorder
            them anytime before voting starts.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-sans font-medium text-foreground block">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Treasurer"
              className="text-input h-10 text-xs font-sans w-full"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-sans font-medium text-foreground block">
              Voting Mode
            </label>
            <div className="grid grid-cols-2 border border-border bg-muted/40 p-1 gap-1">
              <button
                type="button"
                onClick={() => setMode("single")}
                disabled={isSubmitting}
                className={`py-2 text-xs font-sans transition-colors cursor-pointer ${
                  mode === "single"
                    ? "bg-card text-foreground font-semibold border border-border shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Single Choice
              </button>
              <button
                type="button"
                onClick={() => setMode("multiple")}
                disabled={isSubmitting}
                className={`py-2 text-xs font-sans transition-colors cursor-pointer ${
                  mode === "multiple"
                    ? "bg-card text-foreground font-semibold border border-border shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Multiple Choice
              </button>
            </div>
          </div>

          {mode === "multiple" && (
            <div className="space-y-1.5">
              <label
                htmlFor="modal-position-max-selections"
                className="block text-xs font-sans font-medium text-foreground"
              >
                Maximum selections per voter
              </label>
              <input
                id="modal-position-max-selections"
                type="number"
                min={2}
                step={1}
                value={maxSelections}
                onChange={(event) =>
                  setMaxSelections(Number(event.target.value))
                }
                className="text-input h-10 w-full text-xs font-sans"
                disabled={isSubmitting}
                required
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-sans font-medium text-foreground block">
              Description
            </label>
            <textarea
              rows={3}
              maxLength={255}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe the responsibilities of this office..."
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
              disabled={isSubmitting}
              className="btn btn-primary h-10 px-5 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Add01Icon size={14} />
              <span>{isSubmitting ? "Adding..." : "Add Position"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
