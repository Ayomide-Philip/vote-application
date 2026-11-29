"use client";

import { useState } from "react";
import { Add01Icon } from "hugeicons-react";
import {
  AddPositionModal,
  PositionsPanel,
  useElectionRole,
} from "@/components/election-detail";
import type { PositionItem } from "@/server/types/election.types";

const INITIAL_POSITIONS: PositionItem[] = [
  {
    id: "pos-1",
    election_id: "demo",
    title: "President",
    description:
      "Leads the executive council, chairs meetings, and represents the faculty.",
    display_order: 1,
  },
  {
    id: "pos-2",
    election_id: "demo",
    title: "Vice President",
    description:
      "Supports the President and oversees academic & welfare committees.",
    display_order: 2,
  },
  {
    id: "pos-3",
    election_id: "demo",
    title: "General Secretary",
    description:
      "Manages official correspondence, minutes, and council records.",
    display_order: 3,
  },
  {
    id: "pos-4",
    election_id: "demo",
    title: "Financial Secretary",
    description: "Maintains budgets, dues records, and financial reports.",
    display_order: 4,
  },
  {
    id: "pos-5",
    election_id: "demo",
    title: "Public Relations Officer",
    description:
      "Coordinates announcements, student outreach, and event publicity.",
    display_order: 5,
  },
];

export default function ElectionPositionsPage() {
  const { role } = useElectionRole();
  const isAdmin = role === "admin";
  const [positions, setPositions] = useState<PositionItem[]>(INITIAL_POSITIONS);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const candidateCounts: Record<string, number> = {
    President: 2,
    "Vice President": 1,
  };

  const nextOrder =
    positions.length > 0
      ? Math.max(...positions.map((p) => p.display_order)) + 1
      : 1;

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
        candidateCounts={candidateCounts}
        readOnly={!isAdmin}
        onRemovePosition={(id) =>
          setPositions((prev) => prev.filter((p) => p.id !== id))
        }
      />

      {isAdmin && (
        <AddPositionModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          existingTitles={positions.map((p) => p.title)}
          nextOrder={nextOrder}
          onAdd={(data) =>
            setPositions((prev) => [
              ...prev,
              { id: `pos-${Date.now()}`, election_id: "demo", ...data },
            ])
          }
        />
      )}
    </div>
  );
}
