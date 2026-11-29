import { cacheLife, cacheTag } from "next/cache";
import { UUID_REGEX } from "../lib/validation";
import pool from "../config/db";
import {
  GET_ELECTION_BY_ID_QUERY,
  GET_ELECTION_DETAILS_QUERY,
  GET_USER_STATUS_AND_ROLE_QUERY,
} from "../query/election";
import {
  CachedElectionDetails,
  CachedUserElection,
  CachedUserElectionRoleAndStatus,
} from "../types/election.types";

export const getCachedUserElection = async (
  electionId: string,
  userId?: string,
): Promise<CachedUserElection | null> => {
  "use cache";
  if (
    !userId ||
    !electionId ||
    !UUID_REGEX.test(electionId?.trim()) ||
    !UUID_REGEX.test(userId?.trim())
  )
    return null;

  cacheLife({
    stale: 60 * 20,
    revalidate: 60 * 20,
    expire: 60 * 60,
  });

  cacheTag(`user-election-${userId?.trim()}-${electionId?.trim()}`);

  const { rows, rowCount } = await pool.query(GET_ELECTION_BY_ID_QUERY, [
    electionId?.trim(),
    userId?.trim(),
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
): Promise<CachedElectionDetails | null> => {
  "use cache";
  if (!electionId || !UUID_REGEX.test(electionId?.trim())) return null;

  cacheLife({
    stale: 60 * 20,
    revalidate: 60 * 20,
    expire: 60 * 60,
  });

  cacheTag(`election-${electionId?.trim()}`);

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
