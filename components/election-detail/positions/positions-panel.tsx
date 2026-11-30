"use client";

import { useState } from "react";
import { CheckListIcon, Delete02Icon, UserIcon } from "hugeicons-react";
import type { PositionItem } from "@/server/types/election.types";

interface PositionsPanelProps {
  positions: PositionItem[];
  candidateCounts: Record<string, number>;
  onRemovePosition?: (positionId: string) => void;
  onReorderPositions?: (orderedIds: string[]) => void;
  deletingId?: string | null;
  readOnly?: boolean;
}

export function PositionsPanel({
  positions,
  candidateCounts,
  onRemovePosition,
  onReorderPositions,
  deletingId = null,
  readOnly = false,
}: PositionsPanelProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const sortedPositions = [...positions].sort(
    (a, b) => a.display_order - b.display_order || a.title.localeCompare(b.title),
  );

  const canDrag = !readOnly && Boolean(onReorderPositions) && sortedPositions.length > 1;

  const handleDrop = (targetId: string) => {
    if (!canDrag || !draggedId || draggedId === targetId || !onReorderPositions) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const currentIds = sortedPositions.map((p) => p.id);
    const fromIndex = currentIds.indexOf(draggedId);
    const toIndex = currentIds.indexOf(targetId);

    if (fromIndex === -1 || toIndex === -1) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const nextIds = [...currentIds];
    const [moved] = nextIds.splice(fromIndex, 1);
    nextIds.splice(toIndex, 0, moved);

    setDraggedId(null);
    setDragOverId(null);
    onReorderPositions(nextIds);
  };

  if (sortedPositions.length === 0) {
    return (
      <div className="border border-border bg-card p-10 text-center space-y-2">
        <div className="w-10 h-10 border border-border bg-muted/40 text-muted-foreground flex items-center justify-center mx-auto">
          <CheckListIcon size={18} />
        </div>
        <p className="text-sm font-heading font-medium text-foreground">
          No positions configured yet
        </p>
        <p className="text-xs font-sans text-muted-foreground">
          {readOnly
            ? "Contested offices will appear here once the administrator adds them."
            : "Add your first contested office to start building the ballot."}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
      {sortedPositions.map((pos) => {
        const count = candidateCounts[pos.title] || 0;
        const orderLabel = String(pos.display_order).padStart(2, "0");
        const isDragging = draggedId === pos.id;
        const isDragOver = dragOverId === pos.id && draggedId !== pos.id;

        return (
          <div
            key={pos.id}
            draggable={canDrag}
            onDragStart={() => {
              if (canDrag) setDraggedId(pos.id);
            }}
            onDragOver={(e) => {
              if (!canDrag) return;
              e.preventDefault();
              if (dragOverId !== pos.id) setDragOverId(pos.id);
            }}
            onDragLeave={() => {
              if (dragOverId === pos.id) setDragOverId(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              handleDrop(pos.id);
            }}
            onDragEnd={() => {
              setDraggedId(null);
              setDragOverId(null);
            }}
            className={`bg-card border transition-all flex flex-col justify-between ${
              canDrag ? "cursor-grab active:cursor-grabbing" : ""
            } ${
              isDragging
                ? "opacity-50 border-brand"
                : isDragOver
                  ? "border-brand bg-brand/5 ring-1 ring-brand"
                  : "border-border hover:border-brand/50"
            }`}
          >
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 border border-border bg-muted/40 font-heading font-bold text-[11px] tracking-wider text-brand">
                    #{orderLabel}
                  </span>
                  {canDrag && (
                    <span className="text-[10px] font-sans text-muted-foreground/70 select-none">
                      Drag to reorder
                    </span>
                  )}
                </div>

                {!readOnly && onRemovePosition && (
                  <button
                    type="button"
                    onClick={() => onRemovePosition(pos.id)}
                    disabled={deletingId === pos.id}
                    className="p-1.5 text-muted-foreground hover:text-status-rejected border border-transparent hover:border-border transition-colors cursor-pointer disabled:opacity-50"
                    title="Remove position"
                    aria-label={`Remove ${pos.title}`}
                  >
                    <Delete02Icon size={15} />
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <h2 className="font-heading font-semibold text-base text-foreground">
                  {pos.title}
                </h2>
                {pos.description && (
                  <p className="text-xs font-sans text-muted-foreground leading-relaxed line-clamp-3">
                    {pos.description}
                  </p>
                )}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-border/60 bg-muted/10 flex items-center justify-between text-xs font-sans">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <UserIcon size={13} className="text-brand shrink-0" />
                <span>
                  <strong className="text-foreground font-semibold tabular-nums">
                    {count}
                  </strong>{" "}
                  {count === 1 ? "candidate" : "candidates"}
                </span>
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
