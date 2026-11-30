import { auth } from "@/auth";
import pool from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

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

  const userId = req.auth.user.id;
  const { electionId, positionId } = await params;

  if (
    !electionId?.trim() ||
    !positionId?.trim() ||
    !UUID_REGEX.test(positionId?.trim()) ||
    !UUID_REGEX.test(electionId?.trim()) ||
    !userId?.trim() ||
    !UUID_REGEX.test(userId?.trim())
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

  try {
    const existingUser = await pool.query(
      "SELECT id, is_verified FROM users WHERE id=$1",
      [userId],
    );

    if (existingUser.rowCount === 0) {
      return NextResponse.json(
        {
          error: "Unauthorized Access",
        },
        {
          status: 400,
        },
      );
    }

    if (!existingUser.rows[0].is_verified) {
      return NextResponse.json(
        {
          error: "Email not verified",
        },
        {
          status: 401,
        },
      );
    }

    const { rows: electionRows, rowCount } = await pool.query(
      "SELECT start_time, end_time FROM elections WHERE id = $1 AND creator_id = $2",
      [electionId?.trim(), userId?.trim()],
    );

    if (rowCount === 0) {
      return NextResponse.json(
        {
          error: "You dont have permission to delete the position",
        },
        {
          status: 400,
        },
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
              ? "Cannot delete positions after the election has ended"
              : "Cannot delete positions after the election has started",
        },
        {
          status: 400,
        },
      );
    }

    await pool.query("DELETE FROM positions WHERE id=$1 AND election_id=$2", [
      positionId?.trim(),
      electionId?.trim(),
    ]);

    revalidateTag(`election-positions-${electionId}`, {
      expire: 0,
    });

    return NextResponse.json(
      {
        message: "Position deleted successfully",
      },
      {
        status: 200,
      },
    );
  } catch (err) {
    console.log(err);
    return NextResponse.json(
      {
        error: " An error occurred while deleting the position.",
      },
      {
        status: 500,
      },
    );
  }
});
