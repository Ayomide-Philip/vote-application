import { cacheLife, cacheTag } from "next/cache";
import { UUID_REGEX } from "../lib/validation";
import pool from "../config/db";
import {
  GET_ELECTION_DETAILS_QUERY,
  GET_USER_EXISTS_IN_ELECTION_QUERY,
  GET_USER_STATUS_AND_ROLE_QUERY,
} from "../query/election";
import {
  CachedElectionDetails,
  CachedUserElectionRoleAndStatus,
} from "../types/election.types";
import { GET_ALL_POSITIONS_QUERY } from "../query/position";

export const getCachedUserElectionRoleAndStatus = async (
  electionId: string,
  userId: string | null,
): Promise<CachedUserElectionRoleAndStatus | null> => {
  "use cache";

  if (
    !electionId ||
    !userId ||
    !UUID_REGEX.test(electionId?.trim()) ||
    !UUID_REGEX.test(userId?.trim())
  )
    return null;

  cacheLife({
    stale: 60 * 60,
    expire: 60 * 60 * 2,
    revalidate: 60 * 60,
  });

  cacheTag(`user-election-role-status-${electionId?.trim()}-${userId?.trim()}`);

  const { rows, rowCount } = await pool.query(GET_USER_STATUS_AND_ROLE_QUERY, [
    userId?.trim(),
    electionId?.trim(),
  ]);

  if (rowCount === 0) return null;

  return rows[0];
};

export const getCachedElection = async (
  electionId: string,
  userId: string | null,
): Promise<CachedElectionDetails | null> => {
  "use cache";
  if (!electionId || !UUID_REGEX.test(electionId?.trim())) return null;

  cacheLife({
    stale: 60 * 60,
    revalidate: 60 * 60,
    expire: 60 * 60 * 2,
  });

  cacheTag(`election-${electionId?.trim()}`);

  const { rowCount: userExists } = await pool.query(
    GET_USER_EXISTS_IN_ELECTION_QUERY,
    [userId?.trim(), electionId?.trim()],
  );

  if (userExists === 0) return null;

  const { rows, rowCount } = await pool.query(GET_ELECTION_DETAILS_QUERY, [
    electionId?.trim(),
  ]);

  if (rowCount === 0) return null;

  const election = rows[0];

  return {
    ...election,
    start_time: new Date(election.start_time).toISOString(),
    end_time: new Date(election.end_time).toISOString(),
    created_at: new Date(election.created_at).toISOString(),
  };
};

export const getCachedElectionPositions = async (
  electionId: string,
  userId: string | null,
) => {
  "use cache";

  if (!electionId?.trim() || !UUID_REGEX.test(electionId?.trim())) return null;

  cacheLife({
    stale: 60 * 60,
    revalidate: 60 * 60,
    expire: 60 * 60 * 2,
  });

  cacheTag(`election-positions-${electionId?.trim()}`);

  const { rowCount } = await pool.query(GET_USER_EXISTS_IN_ELECTION_QUERY, [
    userId?.trim(),
    electionId?.trim(),
  ]);

  if (rowCount === 0) return null;

  const { rows } = await pool.query(GET_ALL_POSITIONS_QUERY, [
    electionId?.trim(),
  ]);

  return rows;
};
