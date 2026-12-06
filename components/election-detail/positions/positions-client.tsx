"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import { Add01Icon, LockKeyIcon } from "hugeicons-react";
import type { PositionItem } from "@/server/types/election.types";
import { useElectionRole } from "../election-context";
import { AddPositionModal } from "./add-position-modal";
import { PositionsPanel } from "./positions-panel";

interface PositionsClientProps {
  electionId: string;
  initialPositions: PositionItem[];
  startTime: string;
  endTime: string;
}

export function PositionsClient({
  electionId,
  initialPositions,
  startTime,
  endTime,
}: PositionsClientProps) {
  const router = useRouter();
  const { role } = useElectionRole();
  const isAdmin = role === "admin";

  const [positions, setPositions] = useState<PositionItem[]>(initialPositions);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timeout = setTimeout(update, 0);
    const interval = setInterval(update, 30_000);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, []);

  const hasStarted = now !== null && now >= new Date(startTime).getTime();
  const hasEnded = now !== null && now > new Date(endTime).getTime();
  const canEdit = isAdmin && !hasStarted;

  const handleAddPosition = async (data: {
    title: string;
    description: string;
    mode: "single" | "multiple";
  }): Promise<boolean> => {
    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/positions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
      );

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(json.error || "Unable to create position.");
        return false;
      }

      if (json.position) {
        setPositions((prev) => [
          ...prev,
          { ...json.position, total_candidate: 0 },
        ]);
      }
      gooeyToast.success(json.message || `Added "${data.title}" position.`);
      router.refresh();
      return true;
    } catch {
      gooeyToast.error("Network error while creating position.");
      return false;
    }
  };

  const handleRemovePosition = async (positionId: string) => {
    if (deletingId) return;
    setDeletingId(positionId);

    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/positions/${encodeURIComponent(positionId)}`,
        { method: "DELETE" },
      );

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        gooeyToast.error(json.error || "Unable to delete position.");
        return;
      }

      setPositions((prev) => prev.filter((p) => p.id !== positionId));
      gooeyToast.success(json.message || "Position deleted successfully.");
      router.refresh();
    } catch {
      gooeyToast.error("Network error while deleting position.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleReorderPositions = async (orderedIds: string[]) => {
    const previous = positions;
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));

    setPositions((prev) =>
      prev.map((p) => ({
        ...p,
        display_order: orderMap.get(p.id) ?? p.display_order,
      })),
    );

    try {
      const res = await fetch(
        `/api/election/${encodeURIComponent(electionId)}/positions`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderedIds }),
        },
      );

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPositions(previous);
        gooeyToast.error(json.error || "Unable to reorder positions.");
        return;
      }

      gooeyToast.success(json.message || "Positions reordered.");
      router.refresh();
    } catch {
      setPositions(previous);
      gooeyToast.error("Network error while reordering positions.");
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-heading font-medium tracking-tight text-foreground">
              Positions
            </h1>
            <span className="px-2.5 py-0.5 border border-border bg-card font-sans text-[11px] font-medium text-muted-foreground tabular-nums">
              {positions.length}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground font-sans">
            {canEdit
              ? "Configure contested offices and drag cards to set their ballot order."
              : "Contested offices configured for this election."}
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="btn btn-primary h-10 px-4 w-full sm:w-auto text-xs font-bold tracking-wider flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Add01Icon size={15} />
            <span>Add Position</span>
          </button>
        )}
      </div>

      {isAdmin && hasStarted && (
        <div className="px-4 py-3 border border-border bg-card text-xs font-sans text-muted-foreground flex items-center gap-2.5">
          <LockKeyIcon size={15} className="text-brand shrink-0" />
          <span>
            {hasEnded
              ? "This election has ended. Positions can no longer be added, reordered, or removed."
              : "Voting has started. Positions are locked and can no longer be modified."}
          </span>
        </div>
      )}

      <PositionsPanel
        positions={positions}
        deletingId={deletingId}
        readOnly={!canEdit}
        onRemovePosition={handleRemovePosition}
        onReorderPositions={handleReorderPositions}
      />

      {canEdit && (
        <AddPositionModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          existingTitles={positions.map((p) => p.title)}
          onAdd={handleAddPosition}
        />
      )}
    </div>
  );
}
