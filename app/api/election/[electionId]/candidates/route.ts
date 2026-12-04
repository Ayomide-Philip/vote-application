import { auth } from "@/auth";
import pool from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import {
  GET_USER_EXISTS_IN_ELECTION_QUERY,
  GET_USER_IS_ADMIN_OF_ELECTION_QUERY,
} from "@/server/query/election";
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

  const adminUserId = req.auth.user.id;
  const { electionId } = await params;
  const { email, department, position_id, manifesto } = await req
    .json()
    .catch(() => ({}));

  if (
    !adminUserId?.trim() ||
    !electionId?.trim() ||
    !position_id?.trim() ||
    !UUID_REGEX.test(electionId) ||
    !UUID_REGEX.test(position_id) ||
    !UUID_REGEX.test(adminUserId)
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

  if (!email?.trim() || !department?.trim() || !manifesto?.trim()) {
    return NextResponse.json(
      {
        error: "Missing Required Fields",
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

    const { rowCount: isAdminRowCount } = await pool.query(
      GET_USER_IS_ADMIN_OF_ELECTION_QUERY,
      [electionId, adminUserId],
    );

    if (isAdminRowCount === 0) {
      return NextResponse.json(
        {
          error: "You are not authorized to add candidates to this election",
        },
        {
          status: 403,
        },
      );
    }

    const { rows: existingUserRows } = await pool.query(
      `select id from users where email = $1`,
      [email],
    );

    if (existingUserRows.length === 0) {
      return NextResponse.json(
        {
          error: "User with the provided email does not exist",
        },
        {
          status: 404,
        },
      );
    }

    const candidateUserId = existingUserRows[0].id;

    if (candidateUserId === adminUserId) {
      return NextResponse.json(
        {
          error: "You cannot add yourself as a candidate",
        },
        {
          status: 400,
        },
      );
    }

    const { rowCount: userExistsInElection } = await pool.query(
      GET_USER_EXISTS_IN_ELECTION_QUERY,
      [candidateUserId, electionId],
    );

    if (userExistsInElection === 0) {
      return NextResponse.json(
        {
          error: "User is not part of this election",
        },
        {
          status: 400,
        },
      );
    }

    const { rowCount: positionExists } = await pool.query(
      `select id from positions where id = $1 and election_id = $2`,
      [position_id, electionId],
    );

    if (positionExists === 0) {
      return NextResponse.json(
        {
          error: "Position does not exist in this election",
        },
        {
          status: 400,
        },
      );
    }

    const { rowCount: candidateExists } = await pool.query(
      `select id from candidates where user_id = $1 and election_id = $2`,
      [candidateUserId, electionId],
    );

    if ((candidateExists ?? 0) > 0) {
      return NextResponse.json(
        {
          error: "User is already a candidate in this election",
        },
        {
          status: 400,
        },
      );
    }

    await pool.query(
      `INSERT INTO candidates (user_id, election_id, department, manifesto, position_id) VALUES ($1, $2, $3, $4, $5)`,
      [candidateUserId, electionId, department, manifesto, position_id],
    );
  } catch (err) {
    console.log(err);
    return NextResponse.json(
      {
        error: "Cannot Add Candidate",
      },
      {
        status: 500,
      },
    );
  }
});
