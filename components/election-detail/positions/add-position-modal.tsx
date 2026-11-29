"use client";

import { useState } from "react";
import { gooeyToast } from "goey-toast";
import { Add01Icon, Cancel01Icon } from "hugeicons-react";
import type { PositionItem } from "@/server/types/election.types";

interface AddPositionModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTitles: string[];
  nextOrder: number;
  onAdd: (position: Omit<PositionItem, "id" | "election_id">) => void;
}

export function AddPositionModal({
  isOpen,
  onClose,
  existingTitles,
  nextOrder,
  onAdd,
}: AddPositionModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState(String(nextOrder));

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const orderNum = Number(displayOrder);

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

    if (!Number.isInteger(orderNum) || orderNum < 1 || orderNum > 100) {
      gooeyToast.error("Display order must be between 1 and 100.");
      return;
    }

    onAdd({
      title: cleanTitle,
      description: cleanDescription,
      display_order: orderNum,
    });

    gooeyToast.success(`Added "${cleanTitle}" position.`);
    setTitle("");
    setDescription("");
    setDisplayOrder(String(nextOrder + 1));
    onClose();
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
          className="absolute top-4 right-4 p-1.5 text-muted-foreground hover:text-foreground border border-transparent hover:border-border transition-colors cursor-pointer"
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
            Define an office and its ballot display order.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-sans font-medium text-foreground block">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Treasurer"
                className="text-input h-10 text-xs font-sans w-full"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-sans font-medium text-foreground block">
                Order
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className="text-input h-10 text-xs font-sans w-full"
                required
              />
            </div>
          </div>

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
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary h-10 px-4 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary h-10 px-5 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Add01Icon size={14} />
              <span>Add Position</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
