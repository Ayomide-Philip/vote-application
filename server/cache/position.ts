import { cacheLife, cacheTag } from "next/cache";
import pool from "../config/db";
import { UUID_REGEX } from "../lib/validation";
import { GET_USER_EXISTS_IN_ELECTION_QUERY } from "../query/election";
import { GET_ALL_POSITIONS_QUERY } from "../query/position";

export const getCachedPositions = async (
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

  return rows.map((row) => ({
    ...row,
    application_start_time: row.application_start_time
      ? new Date(row.application_start_time).toISOString()
      : null,
    application_end_time: row.application_end_time
      ? new Date(row.application_end_time).toISOString()
      : null,
  }));
};
