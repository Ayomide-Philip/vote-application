import { NextResponse } from "next/server";
import pool from "@/server/config/db";
import { hashReceiptCode, isValidReceiptCode } from "@/server/lib/receipt";

interface VerifyRow {
  cast_at: Date | string;
  election_title: string;
  election_code: string;
  end_time: Date | string;
  current_time: Date | string;
  selections_recorded: number;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const code =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>).code
      : null;

  if (!isValidReceiptCode(code)) {
    return NextResponse.json(
      { error: "Enter the 16-character receipt code shown after voting." },
      { status: 400 },
    );
  }

  try {
    const { rows } = await pool.query<VerifyRow>(
      `SELECT
         b.cast_at,
         e.title AS election_title,
         e.election_code,
         e.end_time,
         clock_timestamp() AS current_time,
         (SELECT COUNT(*)::int FROM ballot_selections AS bs WHERE bs.ballot_id = b.id) AS selections_recorded
       FROM ballots AS b
       INNER JOIN elections AS e ON e.id = b.election_id
       WHERE b.receipt_hash = $1`,
      [hashReceiptCode(code)],
    );

    if (rows.length === 0) {
      return NextResponse.json(
        {
          error:
            "We could not find a recorded ballot matching that code. Check that you typed all 16 characters correctly.",
        },
        { status: 404 },
      );
    }

    const row = rows[0];
    const concluded = new Date(row.current_time) >= new Date(row.end_time);

    return NextResponse.json(
      {
        found: true,
        election_title: row.election_title,
        election_code: row.election_code,
        cast_at: new Date(row.cast_at).toISOString(),
        end_time: new Date(row.end_time).toISOString(),
        concluded,
        selections_recorded: row.selections_recorded,
      },
      { status: 200 },
    );
  } catch (error) {
    console.log("Unable to verify receipt:", error);
    return NextResponse.json(
      {
        error: "Unable to verify the receipt right now.",
      },
      {
        status: 500,
      },
    );
  }
}
