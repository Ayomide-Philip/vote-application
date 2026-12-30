import { auth } from "@/auth";
import { NextResponse } from "next/server";
import pool from "@/server/config/db";

interface AnalyticsRow {
  election_id: string;
  election_title: string;
  election_code: string;
  domain_label: string | null;
  start_time: Date | string;
  end_time: Date | string;
  current_time: Date | string;
  results_visibility: "REAL_TIME" | "POST_ELECTION";
  eligible_voters: number;
  ballots_cast: number;
  pending_voters: number;
}

export const GET = auth(async (req) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  try {
    const { rows } = await pool.query<AnalyticsRow>(
      `WITH my_elections AS (
         SELECT id FROM elections WHERE creator_id = $1
         UNION
         SELECT election_id FROM voters WHERE user_id = $1
         UNION
         SELECT election_id FROM candidates WHERE user_id = $1 AND status = 'approved'
       )
       SELECT
         e.id AS election_id,
         e.title AS election_title,
         e.election_code,
         e.domain_label,
         e.start_time,
         e.end_time,
         clock_timestamp() AS current_time,
         e.results_visibility,
         (SELECT COUNT(*)::int FROM voters AS v
          WHERE v.election_id = e.id AND v.status = 'approved') AS eligible_voters,
         (SELECT COUNT(*)::int FROM ballots AS b
          WHERE b.election_id = e.id) AS ballots_cast,
         (SELECT COUNT(*)::int FROM voters AS v
          WHERE v.election_id = e.id AND v.status = 'pending') AS pending_voters
       FROM my_elections AS me
       INNER JOIN elections AS e ON e.id = me.id
       ORDER BY e.end_time DESC`,
      [req.auth.user.id],
    );

    const elections = rows.map((row) => {
      const now = new Date(row.current_time);
      const start = new Date(row.start_time);
      const end = new Date(row.end_time);
      return {
        election_id: row.election_id,
        election_title: row.election_title,
        election_code: row.election_code,
        domain_label: row.domain_label ?? "—",
        eligible_voters: row.eligible_voters,
        ballots_cast: row.ballots_cast,
        pending_voters: row.pending_voters,
        turnout_rate:
          row.eligible_voters > 0
            ? Number(
                ((row.ballots_cast / row.eligible_voters) * 100).toFixed(1),
              )
            : 0,
        concluded: now >= end,
        active: now >= start && now < end,
        results_visibility: row.results_visibility,
      };
    });

    const totalEligible = elections.reduce(
      (sum, item) => sum + item.eligible_voters,
      0,
    );
    const totalBallots = elections.reduce(
      (sum, item) => sum + item.ballots_cast,
      0,
    );

    return NextResponse.json(
      {
        summary: {
          turnout_rate:
            totalEligible > 0
              ? Number(((totalBallots / totalEligible) * 100).toFixed(1))
              : 0,
          total_ballots: totalBallots,
          total_eligible: totalEligible,
          elections_count: elections.length,
          concluded_count: elections.filter((item) => item.concluded).length,
          active_count: elections.filter((item) => item.active).length,
        },
        elections,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Unable to load analytics:", error);
    return NextResponse.json(
      { error: "Unable to load analytics" },
      { status: 500 },
    );
  }
});
