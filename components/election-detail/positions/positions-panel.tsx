"use client";

import { useEffect, useRef, useState } from "react";
import { CheckListIcon, Delete02Icon, UserIcon } from "hugeicons-react";
import type { PositionItem } from "@/server/types/election.types";

interface PositionsPanelProps {
  positions: PositionItem[];
  onRemovePosition?: (positionId: string) => void;
  onReorderPositions?: (orderedIds: string[]) => void;
  deletingId?: string | null;
  readOnly?: boolean;
}

interface DragState {
  id: string;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  offsetX: number;
  offsetY: number;
  width: number;
  active: boolean;
}

function GripDotsIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="3.5" cy="2.5" r="1" />
      <circle cx="8.5" cy="2.5" r="1" />
      <circle cx="3.5" cy="6" r="1" />
      <circle cx="8.5" cy="6" r="1" />
      <circle cx="3.5" cy="9.5" r="1" />
      <circle cx="8.5" cy="9.5" r="1" />
    </svg>
  );
}

function formatApplicationWindow(start: string, end: string) {
  const formatter = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  return `${formatter.format(new Date(start))} – ${formatter.format(new Date(end))}`;
}

export function PositionsPanel({
  positions,
  onRemovePosition,
  onReorderPositions,
  deletingId = null,
  readOnly = false,
}: PositionsPanelProps) {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [previewOrder, setPreviewOrder] = useState<string[] | null>(null);

  const sortedPositions = [...positions].sort(
    (a, b) =>
      a.display_order - b.display_order || a.title.localeCompare(b.title),
  );

  const canDrag =
    !readOnly && Boolean(onReorderPositions) && sortedPositions.length > 1;

  const latestRef = useRef({
    dragState,
    previewOrder,
    sortedPositions,
    onReorderPositions,
  });

  useEffect(() => {
    latestRef.current = {
      dragState,
      previewOrder,
      sortedPositions,
      onReorderPositions,
    };
  });

  const isPointerTracking = Boolean(dragState);

  useEffect(() => {
    if (!isPointerTracking) return;

    const handlePointerMove = (e: PointerEvent) => {
      const { dragState: currentDrag, sortedPositions: sorted } =
        latestRef.current;
      if (!currentDrag) return;

      const dx = e.clientX - currentDrag.startX;
      const dy = e.clientY - currentDrag.startY;
      const movedEnough = currentDrag.active || Math.hypot(dx, dy) > 6;

      setDragState((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              active: movedEnough,
            }
          : null,
      );

      if (!movedEnough) return;

      const elements = document.elementsFromPoint(e.clientX, e.clientY);
      const targetCard = elements.find((el) =>
        el.hasAttribute("data-position-card-id"),
      );
      const targetId = targetCard?.getAttribute("data-position-card-id");

      if (targetId && targetId !== currentDrag.id) {
        setPreviewOrder((prev) => {
          const current = prev ?? sorted.map((p) => p.id);
          const fromIndex = current.indexOf(currentDrag.id);
          const toIndex = current.indexOf(targetId);
          if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
            return prev;
          }
          const next = [...current];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, moved);
          return next;
        });
      }
    };

    const handlePointerUp = () => {
      const {
        dragState: currentDrag,
        previewOrder: currentPreview,
        sortedPositions: sorted,
        onReorderPositions: onReorder,
      } = latestRef.current;

      setDragState(null);
      setPreviewOrder(null);

      if (currentDrag?.active && currentPreview && onReorder) {
        const original = sorted.map((p) => p.id);
        const changed = currentPreview.some((id, idx) => id !== original[idx]);
        if (changed) {
          onReorder(currentPreview);
        }
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isPointerTracking]);

  const positionMap = new Map(sortedPositions.map((p) => [p.id, p]));
  const displayedPositions = previewOrder
    ? previewOrder
        .map((id) => positionMap.get(id))
        .filter((p): p is PositionItem => Boolean(p))
    : sortedPositions;

  const activeDragId = dragState?.active ? dragState.id : null;
  const draggedPosition = activeDragId
    ? (positionMap.get(activeDragId) ?? null)
    : null;
  const draggedIndex = activeDragId
    ? displayedPositions.findIndex((p) => p.id === activeDragId) + 1
    : 0;

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    id: string,
  ) => {
    if (!canDrag || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    const rect = e.currentTarget.getBoundingClientRect();
    setPreviewOrder(sortedPositions.map((p) => p.id));
    setDragState({
      id,
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      active: false,
    });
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
    <>
      <div
        className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-left ${
          activeDragId ? "select-none cursor-grabbing" : ""
        }`}
      >
        {displayedPositions.map((pos, index) => {
          const displayIndex = activeDragId ? index + 1 : pos.display_order;
          const orderLabel = String(displayIndex).padStart(2, "0");
          const isSlotActive = activeDragId === pos.id;

          return (
            <div
              key={pos.id}
              data-position-card-id={pos.id}
              onPointerDown={(e) => handlePointerDown(e, pos.id)}
              className={`transition-colors duration-150 flex flex-col justify-between ${
                canDrag && !activeDragId ? "cursor-grab touch-none" : ""
              } ${
                isSlotActive
                  ? "border-2 border-dashed border-brand bg-brand/5"
                  : "bg-card border border-border hover:border-brand/50"
              }`}
            >
              <div
                className={`p-5 space-y-4 ${
                  isSlotActive ? "opacity-25" : "opacity-100"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {canDrag && (
                      <span
                        className="text-muted-foreground/60"
                        aria-hidden="true"
                      >
                        <GripDotsIcon />
                      </span>
                    )}
                    <span className="px-2.5 py-1 border border-border bg-muted/40 font-heading font-bold text-[11px] tracking-wider text-brand">
                      #{orderLabel}
                    </span>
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

                <div className="text-[11px] font-sans text-muted-foreground">
                  {pos.allow_applications &&
                  pos.application_start_time &&
                  pos.application_end_time ? (
                    <>
                      <span className="font-medium text-foreground">
                        User applications enabled
                      </span>
                      <p className="mt-1">
                        {formatApplicationWindow(
                          pos.application_start_time,
                          pos.application_end_time,
                        )}
                      </p>
                    </>
                  ) : (
                    <span>Admin-assigned candidates</span>
                  )}
                </div>
              </div>

              <div
                className={`px-5 py-3 border-t flex items-center justify-between text-xs font-sans ${
                  isSlotActive
                    ? "border-brand/30 bg-brand/5 opacity-25"
                    : "border-border/60 bg-muted/10"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <UserIcon size={13} className="text-brand shrink-0" />
                  <span>
                    <strong className="text-foreground font-semibold tabular-nums">
                      {pos.total_candidate}
                    </strong>{" "}
                    {pos.total_candidate === 1 ? "candidate" : "candidates"}
                  </span>
                </span>
                {pos.mode && (
                  <span className="px-2 py-0.5 border border-border bg-muted/40 text-[10px] font-sans font-semibold uppercase tracking-wider text-muted-foreground">
                    {pos.mode === "multiple"
                      ? `Up to ${pos.max_selections}`
                      : "One choice"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom Crisp Floating Drag Card */}
      {dragState?.active && draggedPosition && (
        <div
          style={{
            position: "fixed",
            left: dragState.currentX - dragState.offsetX,
            top: dragState.currentY - dragState.offsetY,
            width: dragState.width,
            zIndex: 50,
            pointerEvents: "none",
          }}
          className="bg-card border-2 border-brand shadow-2xl flex flex-col justify-between text-left"
        >
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-brand">
                  <GripDotsIcon />
                </span>
                <span className="px-2.5 py-1 border border-brand/40 bg-brand/15 font-heading font-bold text-[11px] tracking-wider text-brand">
                  #{String(draggedIndex).padStart(2, "0")}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="font-heading font-semibold text-base text-foreground">
                {draggedPosition.title}
              </h2>
              {draggedPosition.description && (
                <p className="text-xs font-sans text-muted-foreground leading-relaxed line-clamp-3">
                  {draggedPosition.description}
                </p>
              )}
            </div>
          </div>

          <div className="px-5 py-3 border-t border-border/60 bg-muted/20 flex items-center justify-between text-xs font-sans">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <UserIcon size={13} className="text-brand shrink-0" />
              <span>
                <strong className="text-foreground font-semibold tabular-nums">
                  {draggedPosition.total_candidate || 0}
                </strong>{" "}
                {(draggedPosition.total_candidate || 0) === 1
                  ? "candidate"
                  : "candidates"}
              </span>
            </span>
          </div>
        </div>
      )}
    </>
  );
}
