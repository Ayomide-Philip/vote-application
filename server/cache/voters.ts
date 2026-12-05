import { cacheLife, cacheTag } from "next/cache";
import { UUID_REGEX } from "../lib/validation";
import { GET_USER_STATUS_AND_ROLE_QUERY } from "../query/election";
import { pool } from "../config/db";
import { GET_VOTERS_IN_ELECTIONS } from "../query/voters";
import type { CachedElectionVoter } from "../types/election.types";

export const getCachedVoters = async (
  electionId: string,
  userId: string | null,
): Promise<CachedElectionVoter[] | null> => {
  "use cache";
  if (
    !electionId?.trim() ||
    !userId?.trim() ||
    !UUID_REGEX.test(electionId?.trim()) ||
    !UUID_REGEX.test(userId?.trim())
  )
    return null;

  cacheLife({
    stale: 60 * 60,
    revalidate: 60 * 60,
    expire: 60 * 60 * 2,
  });

  cacheTag(`election-voters-${electionId?.trim()}`);

  const { rowCount } = await pool.query(GET_USER_STATUS_AND_ROLE_QUERY, [
    userId?.trim(),
    electionId?.trim(),
  ]);

  if (rowCount === 0) return null;

  const { rows: roleAndStatus } = await pool.query(
    GET_USER_STATUS_AND_ROLE_QUERY,
    [userId?.trim(), electionId?.trim()],
  );

  if (roleAndStatus[0].role !== "admin") return null;

  const { rows } = await pool.query(GET_VOTERS_IN_ELECTIONS, [
    electionId?.trim(),
  ]);

  return rows.map((row) => ({
    ...row,
    joined_at: new Date(row.joined_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
  }));
};
