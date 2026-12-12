import { auth } from "@/auth";
import { pool } from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import {
  GET_OPEN_CANDIDATE_APPLICATION_POSITIONS_QUERY,
  GET_PENDING_CANDIDATE_APPLICATIONS_QUERY,
  GET_USER_CANDIDATE_APPLICATION_QUERY,
} from "@/server/query/candidate";
import { GET_USER_STATUS_AND_ROLE_QUERY } from "@/server/query/election";
import { NextResponse } from "next/server";

interface RouteContext {
  params: Promise<{ electionId: string }>;
}

function serializeApplication(row: Record<string, unknown>) {
  const createdAt = row.created_at;
  return {
    ...row,
    created_at:
      createdAt instanceof Date
        ? createdAt.toISOString()
        : new Date(String(createdAt)).toISOString(),
  };
}

export const GET = auth(async (req, { params }: RouteContext) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  const userId = req.auth.user.id.trim();
  const { electionId: rawElectionId } = await params;
  const electionId = rawElectionId.trim();

  if (!UUID_REGEX.test(userId) || !UUID_REGEX.test(electionId)) {
    return NextResponse.json({ error: "Invalid Parameters" }, { status: 400 });
  }

  try {
    const user = await pool.query(
      "SELECT is_verified FROM users WHERE id = $1",
      [userId],
    );
    if (!user.rows[0]?.is_verified) {
      return NextResponse.json(
        { error: "Verified email is required" },
        { status: 403 },
      );
    }

    const membership = await pool.query(GET_USER_STATUS_AND_ROLE_QUERY, [
      userId,
      electionId,
    ]);
    if (membership.rowCount === 0) {
      return NextResponse.json(
        {
          error:
            "You are not authorized to view applications for this election",
        },
        { status: 403 },
      );
    }

    if (membership.rows[0].role === "admin") {
      const { rows } = await pool.query(
        GET_PENDING_CANDIDATE_APPLICATIONS_QUERY,
        [electionId],
      );
      return NextResponse.json(
        { applications: rows.map(serializeApplication) },
        { status: 200 },
      );
    }

    const [applicationResult, openPositionsResult] = await Promise.all([
      pool.query(GET_USER_CANDIDATE_APPLICATION_QUERY, [electionId, userId]),
      pool.query(GET_OPEN_CANDIDATE_APPLICATION_POSITIONS_QUERY, [electionId]),
    ]);

    return NextResponse.json(
      {
        application: applicationResult.rows[0]
          ? serializeApplication(applicationResult.rows[0])
          : null,
        openPositions: openPositionsResult.rows,
        isApprovedVoter: membership.rows[0].status === "approved",
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to load candidate applications" },
      { status: 500 },
    );
  }
});

export const POST = auth(async (req, { params }: RouteContext) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  const userId = req.auth.user.id.trim();
  const { electionId: rawElectionId } = await params;
  const electionId = rawElectionId.trim();
  const body = await req.json().catch(() => ({}));
  const positionId =
    typeof body?.position_id === "string" ? body.position_id.trim() : "";
  const department =
    typeof body?.department === "string" ? body.department.trim() : "";
  const manifesto =
    typeof body?.manifesto === "string" ? body.manifesto.trim() : "";

  if (
    !UUID_REGEX.test(userId) ||
    !UUID_REGEX.test(electionId) ||
    !UUID_REGEX.test(positionId)
  ) {
    return NextResponse.json({ error: "Invalid Parameters" }, { status: 400 });
  }

  if (!department || !manifesto) {
    return NextResponse.json(
      { error: "Department and manifesto are required" },
      { status: 400 },
    );
  }

  try {
    const user = await pool.query(
      "SELECT is_verified FROM users WHERE id = $1",
      [userId],
    );
    if (!user.rows[0]?.is_verified) {
      return NextResponse.json(
        { error: "Verified email is required" },
        { status: 403 },
      );
    }

    const election = await pool.query(
      "SELECT creator_id, start_time FROM elections WHERE id = $1",
      [electionId],
    );
    if (election.rowCount === 0) {
      return NextResponse.json(
        { error: "Election not found" },
        { status: 404 },
      );
    }

    if (election.rows[0].creator_id === userId) {
      return NextResponse.json(
        { error: "Election administrators cannot apply as candidates" },
        { status: 403 },
      );
    }

    const voter = await pool.query(
      "SELECT id FROM voters WHERE election_id = $1 AND user_id = $2 AND status = 'approved'",
      [electionId, userId],
    );
    if (voter.rowCount === 0) {
      return NextResponse.json(
        { error: "Only approved voters can apply to be candidates" },
        { status: 403 },
      );
    }

    const position = await pool.query(
      `SELECT id
       FROM positions
       WHERE id = $1
         AND election_id = $2
         AND allow_applications = true
         AND CURRENT_TIMESTAMP >= application_start_time
         AND CURRENT_TIMESTAMP < application_end_time
         AND CURRENT_TIMESTAMP < $3`,
      [positionId, electionId, election.rows[0].start_time],
    );
    if (position.rowCount === 0) {
      return NextResponse.json(
        { error: "Applications are not open for this position" },
        { status: 400 },
      );
    }

    const { rows } = await pool.query(
      `INSERT INTO candidates (
         election_id, user_id, position_id, department, manifesto, status
       )
       VALUES ($1, $2, $3, $4, $5, 'pending')
       ON CONFLICT (election_id, user_id)
       DO UPDATE SET
         position_id = EXCLUDED.position_id,
         department = EXCLUDED.department,
         manifesto = EXCLUDED.manifesto,
         status = 'pending',
         updated_at = NOW()
       WHERE candidates.status = 'rejected'
       RETURNING id, user_id, election_id, position_id, department, manifesto, status, created_at`,
      [electionId, userId, positionId, department, manifesto],
    );

    if (rows.length === 0) {
      return NextResponse.json(
        {
          error: "You already have a pending or approved candidate application",
        },
        { status: 409 },
      );
    }

    const { rows: applicationRows } = await pool.query(
      GET_USER_CANDIDATE_APPLICATION_QUERY,
      [electionId, userId],
    );

    return NextResponse.json(
      {
        message: "Candidate application submitted for review",
        application: serializeApplication(applicationRows[0]),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to submit candidate application" },
      { status: 500 },
    );
  }
});
