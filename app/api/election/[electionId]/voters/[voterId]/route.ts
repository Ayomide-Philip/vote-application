import { auth } from "@/auth";
import pool from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import { UPDATE_VOTER_STATUS_QUERY } from "@/server/query/voters";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export const PATCH = auth(async (req, { params }) => {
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
  const { electionId: rawElectionId, voterId: rawVoterId } = await params;
  const electionId = rawElectionId?.trim() ?? "";
  const voterId = rawVoterId?.trim() ?? "";

  if (
    !adminUserId ||
    !electionId ||
    !voterId ||
    !UUID_REGEX.test(adminUserId) ||
    !UUID_REGEX.test(electionId) ||
    !UUID_REGEX.test(voterId)
  ) {
    return NextResponse.json(
      {
        error: "Invalid parameters",
      },
      {
        status: 400,
      },
    );
  }

  const body = await req.json().catch(() => ({}));
  const status = typeof body?.status === "string" ? body.status.trim() : "";

  if (status !== "approved" && status !== "rejected") {
    return NextResponse.json(
      {
        error: "Invalid status. Must be 'approved' or 'rejected'.",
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
          error: "Email not verified",
        },
        {
          status: 403,
        },
      );
    }

    const electionResult = await pool.query(
      "SELECT end_time FROM elections WHERE id = $1 AND creator_id = $2",
      [electionId, adminUserId],
    );

    if (electionResult.rowCount === 0) {
      return NextResponse.json(
        {
          error: "You are not authorized to manage voters for this election",
        },
        {
          status: 403,
        },
      );
    }

    if (new Date() > new Date(electionResult.rows[0].end_time)) {
      return NextResponse.json(
        {
          error: "Cannot update voter status after the election has ended",
        },
        {
          status: 400,
        },
      );
    }

    const { rows: updatedRows, rowCount } = await pool.query(
      UPDATE_VOTER_STATUS_QUERY,
      [status, voterId, electionId],
    );

    if (rowCount === 0) {
      return NextResponse.json(
        {
          error: "Voter not found in this election",
        },
        {
          status: 404,
        },
      );
    }

    const targetUserId = updatedRows[0].user_id;

    revalidateTag(`election-voters-${electionId}`, { expire: 0 });
    revalidateTag(`user-election-role-status-${electionId}-${targetUserId}`, {
      expire: 0,
    });

    return NextResponse.json(
      {
        message: `Voter ${status} successfully`,
        status: updatedRows[0].status,
      },
      {
        status: 200,
      },
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      {
        error: "Unable to update voter status",
      },
      {
        status: 500,
      },
    );
  }
});
