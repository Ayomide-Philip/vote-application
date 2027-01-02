import { auth } from "@/auth";
import { getCachedElectionCandidates } from "@/server/cache/candidates";
import pool from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const POST = auth(async (req, { params }) => {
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

  const adminUserId = req.auth.user.id?.trim() ?? "";
  const { electionId: rawElectionId } = await params;
  const electionId = rawElectionId?.trim() ?? "";

  const body = await req.json().catch(() => ({}));
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const department =
    typeof body?.department === "string" ? body.department.trim() : "";
  const positionId =
    typeof body?.position_id === "string" ? body.position_id.trim() : "";
  const manifesto =
    typeof body?.manifesto === "string" ? body.manifesto.trim() : "";

  if (
    !adminUserId ||
    !electionId ||
    !positionId ||
    !UUID_REGEX.test(electionId) ||
    !UUID_REGEX.test(positionId) ||
    !UUID_REGEX.test(adminUserId)
  ) {
    return NextResponse.json({ error: "Invalid Parameters" }, { status: 400 });
  }

  if (!email || !department || !manifesto) {
    return NextResponse.json(
      { error: "Missing Required Fields" },
      { status: 400 },
    );
  }

  try {
    const existingUser = await pool.query(
      "SELECT id, is_verified FROM users WHERE id = $1",
      [adminUserId],
    );

    if (existingUser.rowCount === 0) {
      return NextResponse.json(
        { error: "Unauthorized Access" },
        { status: 401 },
      );
    }

    if (!existingUser.rows[0].is_verified) {
      return NextResponse.json(
        {
          error:
            "Email address not verified. Please verify your email address to access this resource.",
        },
        { status: 403 },
      );
    }

    const { rows: electionRows, rowCount: isAdminRowCount } = await pool.query(
      "SELECT start_time, end_time FROM elections WHERE id = $1 AND creator_id = $2",
      [electionId, adminUserId],
    );

    if (isAdminRowCount === 0) {
      return NextResponse.json(
        { error: "You are not authorized to add candidates to this election" },
        { status: 403 },
      );
    }

    const now = new Date();
    const startTime = new Date(electionRows[0].start_time);
    const endTime = new Date(electionRows[0].end_time);

    if (now >= startTime) {
      return NextResponse.json(
        {
          error:
            now > endTime
              ? "Cannot add candidates after the election has ended"
              : "Cannot add candidates after the election has started",
        },
        { status: 400 },
      );
    }

    const { rows: existingUserRows } = await pool.query(
      "SELECT id FROM users WHERE lower(email) = $1",
      [email],
    );

    if (existingUserRows.length === 0) {
      return NextResponse.json(
        { error: "User with the provided email does not exist" },
        { status: 404 },
      );
    }

    const candidateUserId = existingUserRows[0].id;

    if (candidateUserId === adminUserId) {
      return NextResponse.json(
        { error: "You cannot add yourself as a candidate" },
        { status: 400 },
      );
    }

    const { rowCount: approvedVoterCount } = await pool.query(
      "SELECT id FROM voters WHERE user_id = $1 AND election_id = $2 AND status = 'approved'",
      [candidateUserId, electionId],
    );

    if (approvedVoterCount === 0) {
      return NextResponse.json(
        { error: "User must be an approved voter in this election" },
        { status: 400 },
      );
    }

    const { rowCount: positionExists } = await pool.query(
      "SELECT id FROM positions WHERE id = $1 AND election_id = $2",
      [positionId, electionId],
    );

    if (positionExists === 0) {
      return NextResponse.json(
        { error: "Position does not exist in this election" },
        { status: 400 },
      );
    }

    const { rows: existingCandidateRows } = await pool.query<{
      id: string;
      status: string;
    }>(
      "SELECT id, status FROM candidates WHERE user_id = $1 AND election_id = $2",
      [candidateUserId, electionId],
    );

    const existingCandidate = existingCandidateRows[0];

    if (existingCandidate?.status === "approved") {
      return NextResponse.json(
        { error: "User is already an approved candidate in this election" },
        { status: 409 },
      );
    }

    let resultRows;
    let message = "Candidate added successfully";
    let status = 201;

    if (existingCandidate) {
      const { rows } = await pool.query(
        `UPDATE candidates
         SET position_id = $3,
             department = $4,
             manifesto = $5,
             status = 'approved',
             updated_at = NOW()
         WHERE id = $1 AND election_id = $2
         RETURNING id, user_id, election_id, department, manifesto, position_id, status, created_at`,
        [existingCandidate.id, electionId, positionId, department, manifesto],
      );
      resultRows = rows;
      message =
        existingCandidate.status === "pending"
          ? "Pending application approved and candidate added"
          : "Candidate approved and added";
      status = 200;
    } else {
      const { rows } = await pool.query(
        `INSERT INTO candidates (
           user_id, election_id, department, manifesto, position_id, status
         )
         VALUES ($1, $2, $3, $4, $5, 'approved')
         RETURNING id, user_id, election_id, department, manifesto, position_id, status, created_at`,
        [candidateUserId, electionId, department, manifesto, positionId],
      );
      resultRows = rows;
    }

    revalidateTag(`election-candidates-${electionId}`, { expire: 0 });
    revalidateTag(`election-positions-${electionId}`, { expire: 0 });
    revalidateTag(
      `user-election-role-status-${electionId}-${candidateUserId}`,
      { expire: 0 },
    );

    return NextResponse.json(
      {
        message,
        candidate: resultRows[0],
      },
      { status },
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Cannot Add Candidate" },
      { status: 500 },
    );
  }
});

export const GET = auth(async (req, { params }) => {
  if (!req.auth || !req.auth.user) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  const userId = req.auth.user.id?.trim() ?? "";
  const { electionId: rawElectionId } = await params;
  const electionId = rawElectionId?.trim() ?? "";

  if (
    !electionId ||
    !userId ||
    !UUID_REGEX.test(electionId) ||
    !UUID_REGEX.test(userId)
  ) {
    return NextResponse.json({ error: "Invalid Parameters" }, { status: 400 });
  }

  try {
    const candidates = await getCachedElectionCandidates(electionId, userId);

    if (candidates === null) {
      return NextResponse.json(
        { error: "You are not authorized to view candidates" },
        { status: 403 },
      );
    }

    return NextResponse.json({ candidates }, { status: 200 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Unable to fetch candidates" },
      { status: 500 },
    );
  }
});
