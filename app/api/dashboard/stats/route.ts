import { auth } from "@/auth";
import { NextResponse } from "next/server";
import pool from "@/server/config/db";

export const GET = auth(async (req) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  try {
    const { rows } = await pool.query<{
      total_elections: number;
      total_ballots: number;
      total_approved_voters: number;
      active_elections: number;
      concluded_elections: number;
      avg_turnout: number;
    }>(
      `WITH my_elections AS (
         SELECT id, start_time, end_time
         FROM elections
         WHERE creator_id = $1
         UNION
         SELECT e.id, e.start_time, e.end_time
         FROM voters AS v
         INNER JOIN elections AS e ON e.id = v.election_id
         WHERE v.user_id = $1
         UNION
         SELECT e.id, e.start_time, e.end_time
         FROM candidates AS c
         INNER JOIN elections AS e ON e.id = c.election_id
         WHERE c.user_id = $1 AND c.status = 'approved'
       ),
       turnout AS (
         SELECT
           me.id,
           me.start_time,
           me.end_time,
           (SELECT COUNT(*)::int FROM voters AS v
            WHERE v.election_id = me.id AND v.status = 'approved') AS approved_voters,
           (SELECT COUNT(*)::int FROM ballots AS b
            WHERE b.election_id = me.id) AS ballots_cast
         FROM my_elections AS me
       )
       SELECT
         COUNT(*)::int AS total_elections,
         COALESCE(SUM(ballots_cast), 0)::int AS total_ballots,
         COALESCE(SUM(approved_voters), 0)::int AS total_approved_voters,
         COUNT(*) FILTER (
           WHERE clock_timestamp() BETWEEN start_time AND end_time
         )::int AS active_elections,
         COUNT(*) FILTER (WHERE clock_timestamp() > end_time)::int AS concluded_elections,
         COALESCE(
           ROUND(
             AVG(
               CASE WHEN approved_voters > 0
                 THEN (ballots_cast::numeric / approved_voters) * 100
                 ELSE NULL END
             ),
             1
           ),
           0
         )::float AS avg_turnout
       FROM turnout`,
      [req.auth.user.id],
    );

    return NextResponse.json(rows[0], { status: 200 });
  } catch (error) {
    console.error("Unable to load dashboard stats:", error);
    return NextResponse.json(
      { error: "Unable to load dashboard statistics" },
      { status: 500 },
    );
  }
});
