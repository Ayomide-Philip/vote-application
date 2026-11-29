"use client";

import { CachedUserElectionRoleAndStatus } from "@/server/types/election.types";
import { createContext, useContext, useState } from "react";

export type ElectionRole = "admin" | "voter";

interface ElectionContextValue {
  role: CachedUserElectionRoleAndStatus["role"] | null;
  setRole: (role: CachedUserElectionRoleAndStatus["role"] | null) => void;
}

const ElectionContext = createContext<ElectionContextValue>({
  role: "admin",
  setRole: () => {},
});

export function ElectionRoleProvider({
  initialRole = "admin",
  children,
}: {
  initialRole?: CachedUserElectionRoleAndStatus["role"] | null;
  children: React.ReactNode;
}) {
  const [role, setRole] = useState<
    CachedUserElectionRoleAndStatus["role"] | null
  >(initialRole);

  return (
    <ElectionContext.Provider value={{ role, setRole }}>
      {children}
    </ElectionContext.Provider>
  );
}

export function useElectionRole() {
  return useContext(ElectionContext);
}
