import { auth } from "@/auth";
import { pool } from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const PATCH = auth(async (req, { params }) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  const adminUserId = req.auth.user.id.trim();
  const { electionId: rawElectionId, candidateId: rawCandidateId } =
    await params;
  const electionId = rawElectionId.trim();
  const candidateId = rawCandidateId.trim();
  const body = await req.json().catch(() => ({}));
  const status = body?.status;

  if (
    !UUID_REGEX.test(adminUserId) ||
    !UUID_REGEX.test(electionId) ||
    !UUID_REGEX.test(candidateId)
  ) {
    return NextResponse.json({ error: "Invalid Parameters" }, { status: 400 });
  }

  if (status !== "approved" && status !== "rejected") {
    return NextResponse.json(
      { error: "Status must be approved or rejected" },
      { status: 400 },
    );
  }

  try {
    const user = await pool.query(
      "SELECT is_verified FROM users WHERE id = $1",
      [adminUserId],
    );
    if (!user.rows[0]?.is_verified) {
      return NextResponse.json(
        { error: "Verified email is required" },
        { status: 403 },
      );
    }

    const election = await pool.query(
      "SELECT start_time FROM elections WHERE id = $1 AND creator_id = $2",
      [electionId, adminUserId],
    );
    if (election.rowCount === 0) {
      return NextResponse.json(
        { error: "Only the election administrator can review applications" },
        { status: 403 },
      );
    }

    if (new Date() >= new Date(election.rows[0].start_time)) {
      return NextResponse.json(
        { error: "Candidate applications are locked once the election starts" },
        { status: 400 },
      );
    }

    const { rows, rowCount } = await pool.query(
      `UPDATE candidates
       SET status = $1, updated_at = NOW()
       WHERE id = $2
         AND election_id = $3
         AND status = 'pending'
       RETURNING id, user_id, election_id, position_id, department, manifesto, status`,
      [status, candidateId, electionId],
    );

    if (rowCount === 0) {
      return NextResponse.json(
        { error: "Pending candidate application not found" },
        { status: 404 },
      );
    }

    revalidateTag(`election-candidates-${electionId}`, { expire: 0 });
    revalidateTag(`election-positions-${electionId}`, { expire: 0 });
    revalidateTag(
      `user-election-role-status-${electionId}-${rows[0].user_id}`,
      { expire: 0 },
    );

    return NextResponse.json(
      {
        message: `Candidate application ${status}`,
        candidate: rows[0],
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to update candidate application" },
      { status: 500 },
    );
  }
});

export const DELETE = auth(async (req, { params }) => {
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
  const { electionId: rawElectionId, candidateId: rawCandidateId } =
    await params;
  const electionId = rawElectionId?.trim() ?? "";
  const candidateId = rawCandidateId?.trim() ?? "";

  if (
    !adminUserId?.trim() ||
    !electionId?.trim() ||
    !candidateId?.trim() ||
    !UUID_REGEX.test(adminUserId?.trim()) ||
    !UUID_REGEX.test(electionId?.trim()) ||
    !UUID_REGEX.test(candidateId?.trim())
  ) {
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
        {
          error:
            "You are not authorized to delete candidates from this election",
        },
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
              ? "Cannot delete candidates after the election has ended"
              : "Cannot delete candidates after the election has started",
        },
        { status: 400 },
      );
    }

    const { rows: deletedRows, rowCount } = await pool.query(
      "DELETE FROM candidates WHERE id = $1 AND election_id = $2 RETURNING user_id",
      [candidateId, electionId],
    );

    if (rowCount === 0) {
      return NextResponse.json(
        { error: "Candidate not found in this election" },
        { status: 404 },
      );
    }

    revalidateTag(`election-candidates-${electionId}`, { expire: 0 });
    revalidateTag(`election-positions-${electionId}`, { expire: 0 });
    revalidateTag(
      `user-election-role-status-${electionId}-${deletedRows[0].user_id}`,
      { expire: 0 },
    );

    return NextResponse.json(
      { message: "Candidate deleted successfully" },
      { status: 200 },
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error: "Internal Server Error",
      },
      {
        status: 500,
      },
    );
  }
});
