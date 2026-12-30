import { auth } from "@/auth";
import { NextResponse } from "next/server";
import pool from "@/server/config/db";

interface HistoryRow {
  election_id: string;
  election_title: string;
  election_code: string;
  voted_at: Date | string | null;
  joined_at: Date | string;
  end_time: Date | string;
  current_time: Date | string;
  results_visibility: "REAL_TIME" | "POST_ELECTION";
}

export const GET = auth(async (req) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  try {
    const { rows } = await pool.query<HistoryRow>(
      `SELECT
         e.id AS election_id,
         e.title AS election_title,
         e.election_code,
         v.voted_at,
         v.joined_at,
         e.end_time,
         clock_timestamp() AS current_time,
         e.results_visibility
       FROM voters AS v
       INNER JOIN elections AS e ON e.id = v.election_id
       WHERE v.user_id = $1
         AND v.has_voted = true
       ORDER BY COALESCE(v.voted_at, v.joined_at) DESC`,
      [req.auth.user.id],
    );

    return NextResponse.json(
      {
        records: rows.map((row) => ({
          election_id: row.election_id,
          election_title: row.election_title,
          election_code: row.election_code,
          voted_at: row.voted_at
            ? new Date(row.voted_at).toISOString()
            : null,
          end_time: new Date(row.end_time).toISOString(),
          concluded: new Date(row.current_time) >= new Date(row.end_time),
          results_visible:
            new Date(row.current_time) >= new Date(row.end_time) ||
            row.results_visibility === "REAL_TIME",
        })),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Unable to load voting history:", error);
    return NextResponse.json(
      { error: "Unable to load voting history" },
      { status: 500 },
    );
  }
});
