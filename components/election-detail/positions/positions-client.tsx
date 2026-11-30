"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { gooeyToast } from "goey-toast";
import { Add01Icon } from "hugeicons-react";
import type { PositionItem } from "@/server/types/election.types";
import { useElectionRole } from "../election-context";
import { AddPositionModal } from "./add-position-modal";
import { PositionsPanel } from "./positions-panel";

interface PositionsClientProps {
  electionId: string;
  initialPositions: PositionItem[];
}

export function PositionsClient({
  electionId,
  initialPositions,
}: PositionsClientProps) {
  const router = useRouter();
  const { role } = useElectionRole();
  const isAdmin = role === "admin";

  const [positions, setPositions] = useState<PositionItem[]>(initialPositions);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const nextOrder =
    positions.length > 0
      ? Math.max(...positions.map((p) => p.display_order)) + 1
      : 1;

  const handleAddPosition = async (
    data: Omit<PositionItem, "id" | "election_id">,
  ): Promise<boolean> => {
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
        setPositions((prev) => [...prev, json.position as PositionItem]);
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
            {isAdmin
              ? "Configure contested offices and their ballot order."
              : "Contested offices configured for this election."}
          </p>
        </div>

        {isAdmin && (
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

      <PositionsPanel
        positions={positions}
        candidateCounts={{}}
        deletingId={deletingId}
        readOnly={!isAdmin}
        onRemovePosition={handleRemovePosition}
      />

      {isAdmin && (
        <AddPositionModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          existingTitles={positions.map((p) => p.title)}
          nextOrder={nextOrder}
          onAdd={handleAddPosition}
        />
      )}
    </div>
  );
}
