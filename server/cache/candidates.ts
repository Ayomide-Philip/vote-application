import { cacheLife, cacheTag } from "next/cache";
import pool from "../config/db";
import { UUID_REGEX } from "../lib/validation";
import { GET_ALL_CANDIDATE_FOR_ELECTIONS } from "../query/candidate";
import { GET_USER_STATUS_AND_ROLE_QUERY } from "../query/election";
import type { CachedElectionCandidate } from "../types/election.types";


// candidate per election cache
export const getCachedElectionCandidates = async (
  electionId: string,
  userId: string | null,
): Promise<CachedElectionCandidate[] | null> => {
  "use cache";

  if (
    !electionId?.trim() ||
    !userId?.trim() ||
    !UUID_REGEX.test(electionId?.trim()) ||
    !UUID_REGEX.test(userId?.trim())
  ) {
    return null;
  }

  const cleanElectionId = electionId.trim();
  const cleanUserId = userId.trim();

  cacheLife({
    stale: 60 * 60,
    revalidate: 60 * 60,
    expire: 60 * 60 * 2,
  });

  cacheTag(`election-candidates-${cleanElectionId}`);

  const { rowCount } = await pool.query(GET_USER_STATUS_AND_ROLE_QUERY, [
    cleanUserId,
    cleanElectionId,
  ]);

  if (rowCount === 0) return null;

  const { rows } = await pool.query(GET_ALL_CANDIDATE_FOR_ELECTIONS, [
    cleanElectionId,
  ]);

  return rows.map((row) => ({
    ...row,
    created_at: new Date(row.created_at).toISOString(),
  }));
};
