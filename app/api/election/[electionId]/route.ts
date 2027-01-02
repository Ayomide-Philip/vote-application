import { auth } from "@/auth";
import { revalidateTag } from "next/cache";
import pool from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import { GET_ELECTION_BY_ID_QUERY } from "@/server/query/election";
import { NextResponse } from "next/server";

export const GET = auth(async (req, { params }) => {
  if (!req.auth || !req.auth.user) {
    return NextResponse.json(
      {
        error: "Unauthorized Access",
      },
      {
        status: 401,
      },
    );
  }

  const { electionId } = await params;
  const userId = req.auth.user.id;

  if (!electionId?.trim() || !UUID_REGEX.test(electionId?.trim())) {
    return NextResponse.json(
      {
        error: "Invalid Parameters",
      },
      {
        status: 400,
      },
    );
  }

  try {
    const existingUser = await pool.query(
      "SELECT id, is_verified FROM users WHERE id = $1",
      [userId],
    );

    if (existingUser.rowCount === 0) {
      return NextResponse.json(
        {
          error: "Unauthorized Access",
        },
        {
          status: 401,
        },
      );
    }

    if (!existingUser.rows[0].is_verified) {
      return NextResponse.json(
        {
          error:
            "Email address not verified. Please verify your email address to access this resource.",
        },
        {
          status: 403,
        },
      );
    }

    const electionData = await pool.query(GET_ELECTION_BY_ID_QUERY, [
      electionId,
      userId,
    ]);

    if (electionData.rowCount === 0) {
      return NextResponse.json(
        {
          error: "Election not found or access denied",
        },
        {
          status: 404,
        },
      );
    }

    return NextResponse.json(
      {
        election: electionData.rows[0],
      },
      {
        status: 200,
      },
    );
  } catch (err) {
    console.log(err);
    return NextResponse.json(
      {
        error: "Unable to fetch election data",
      },
      {
        status: 500,
      },
    );
  }
});

export const PATCH = auth(async (req, { params }) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  const { electionId } = await params;
  const userId = req.auth.user.id;

  if (!electionId?.trim() || !UUID_REGEX.test(electionId.trim())) {
    return NextResponse.json({ error: "Invalid Parameters" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 },
    );
  }

  const payload = body as Record<string, unknown>;
  const { title, description, election_type, start_time, end_time } = payload;

  if (
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof election_type !== "string" ||
    typeof start_time !== "string" ||
    typeof end_time !== "string"
  ) {
    return NextResponse.json(
      { error: "Election details, access, and schedule are required" },
      { status: 400 },
    );
  }

  const cleanTitle = title.trim();
  const cleanDescription = description.trim();
  const cleanElectionType = election_type.trim().toLowerCase();
  const startDate = new Date(start_time);
  const endDate = new Date(end_time);

  if (cleanTitle.length < 5 || cleanTitle.length > 255) {
    return NextResponse.json(
      { error: "Title should be 5 to 255 characters long" },
      { status: 400 },
    );
  }

  if (cleanDescription.length < 10 || cleanDescription.length > 1000) {
    return NextResponse.json(
      { error: "Description should be between 10 and 1000 characters long" },
      { status: 400 },
    );
  }

  if (cleanElectionType !== "private" && cleanElectionType !== "public") {
    return NextResponse.json(
      { error: "Election visibility must be either public or private" },
      { status: 400 },
    );
  }

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate.getTime() <= startDate.getTime()
  ) {
    return NextResponse.json(
      {
        error:
          "Enter valid election dates and ensure the end is after the start",
      },
      { status: 400 },
    );
  }

  if (startDate.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "The election start time must be in the future" },
      { status: 400 },
    );
  }

  try {
    const electionResult = await pool.query(
      `SELECT creator_id, start_time, clock_timestamp() >= start_time AS has_started
       FROM elections
       WHERE id = $1`,
      [electionId.trim()],
    );

    if (electionResult.rowCount === 0) {
      return NextResponse.json(
        { error: "Election not found" },
        { status: 404 },
      );
    }

    if (electionResult.rows[0].creator_id !== userId) {
      return NextResponse.json(
        { error: "Only the election administrator can update settings" },
        { status: 403 },
      );
    }

    if (electionResult.rows[0].has_started) {
      return NextResponse.json(
        { error: "Election settings are locked after voting starts" },
        { status: 409 },
      );
    }

    const existingStart = new Date(electionResult.rows[0].start_time);
    if (existingStart.getTime() !== startDate.getTime()) {
      return NextResponse.json(
        { error: "The election start time cannot be changed after creation" },
        { status: 400 },
      );
    }

    const updateResult = await pool.query(
      `UPDATE elections AS e
       SET title = $3,
           description = $4,
           election_type = $5,
           start_time = $6,
           end_time = $7,
           updated_at = NOW()
       WHERE e.id = $1
         AND e.creator_id = $2
         AND clock_timestamp() < e.start_time
         AND $6::timestamptz > clock_timestamp()
         AND NOT EXISTS (
           SELECT 1
           FROM positions AS p
           WHERE p.election_id = e.id
             AND p.allow_applications = true
             AND p.application_end_time >= $6::timestamptz
         )
       RETURNING e.id`,
      [
        electionId.trim(),
        userId,
        cleanTitle,
        cleanDescription,
        cleanElectionType,
        startDate.toISOString(),
        endDate.toISOString(),
      ],
    );

    if (updateResult.rowCount === 0) {
      const currentState = await pool.query(
        `SELECT
           creator_id,
           clock_timestamp() >= start_time AS has_started,
           $2::timestamptz <= clock_timestamp() AS new_start_has_passed,
           EXISTS (
             SELECT 1
             FROM positions AS p
             WHERE p.election_id = elections.id
               AND p.allow_applications = true
               AND p.application_end_time >= $2::timestamptz
           ) AS application_window_conflict
         FROM elections
         WHERE id = $1`,
        [electionId.trim(), startDate.toISOString()],
      );

      if (currentState.rowCount === 0) {
        return NextResponse.json(
          {
            error: "Election not found",
          },
          {
            status: 404,
          },
        );
      }

      if (currentState.rows[0].has_started) {
        return NextResponse.json(
          { error: "Election settings are locked after voting starts" },
          { status: 409 },
        );
      }

      if (currentState.rows[0].new_start_has_passed) {
        return NextResponse.json(
          { error: "The election start time must be in the future" },
          { status: 400 },
        );
      }

      if (currentState.rows[0].application_window_conflict) {
        return NextResponse.json(
          {
            error:
              "The new election start must be after all candidate application windows end",
          },
          { status: 400 },
        );
      }

      return NextResponse.json(
        { error: "Election settings changed. Refresh and try again." },
        { status: 409 },
      );
    }

    revalidateTag(`election-${electionId.trim()}`, { expire: 0 });

    return NextResponse.json(
      { message: "Election settings updated successfully" },
      { status: 200 },
    );
  } catch (error) {
    console.error("Unable to update election settings:", error);
    return NextResponse.json(
      { error: "Unable to update election settings" },
      { status: 500 },
    );
  }
});
