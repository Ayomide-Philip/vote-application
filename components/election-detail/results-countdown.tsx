"use client";

import { useSyncExternalStore } from "react";

function getTimeLeft(endTime: string) {
  const totalSeconds = Math.max(
    0,
    Math.floor((new Date(endTime).getTime() - Date.now()) / 1000),
  );
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}

export function ResultsCountdown({ endTime }: { endTime: string }) {
  const subscribe = (callback: () => void) => {
    const timer = setInterval(callback, 1000);
    return () => clearInterval(timer);
  };
  const getSnapshot = () => getTimeLeft(endTime);
  const getServerSnapshot = () => null;
  const timeLeft = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  return (
    <div className="border border-border bg-card p-5 space-y-2" aria-live="off">
      <p className="text-xs font-bold uppercase tracking-wider font-heading text-muted-foreground">
        Results unlock when voting closes
      </p>
      <p className="font-mono text-2xl font-medium text-brand tabular-nums">
        {timeLeft ?? "—"}
      </p>
      <p className="text-xs text-muted-foreground">
        Voting closes {new Date(endTime).toLocaleString()}.
      </p>
    </div>
  );
}
