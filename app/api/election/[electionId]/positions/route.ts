import { auth } from "@/auth";
import { pool } from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";
import { GET_USER_EXISTS_IN_ELECTION_QUERY } from "@/server/query/election";
import {
  CREATE_POSITION_QUERY,
  GET_ALL_POSITIONS_QUERY,
} from "@/server/query/position";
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

  const userId = req.auth.user.id;
  const { electionId } = await params;

  if (
    !electionId?.trim() ||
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

  const body = await req.json().catch(() => ({}));
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const description =
    typeof body?.description === "string" ? body.description.trim() : "";
  const mode = typeof body?.mode === "string" ? body.mode.trim() : "";
  const maxSelections =
    mode === "single"
      ? 1
      : Number.isInteger(body?.max_selections)
        ? body.max_selections
        : null;
  const allowApplications = body?.allow_applications ?? false;
  const applicationStartValue = body?.application_start_time;
  const applicationEndValue = body?.application_end_time;

  if (!title || !description || !mode) {
    return NextResponse.json(
      {
        error: "Missing required fields",
      },
      {
        status: 400,
      },
    );
  }

  if (title.length < 3 || title.length > 100) {
    return NextResponse.json(
      {
        error: "Title must be between 3 and 100 characters",
      },
      {
        status: 400,
      },
    );
  }

  if (description.length > 255) {
    return NextResponse.json(
      {
        error: "Description must be between 0 and 255 characters",
      },
      {
        status: 400,
      },
    );
  }

  if (!["single", "multiple"].includes(mode)) {
    return NextResponse.json(
      {
        error: "Invalid mode. Must be either 'single' or 'multiple'",
      },
      {
        status: 400,
      },
    );
  }

  if (
    maxSelections === null ||
    (mode === "single" && maxSelections !== 1) ||
    (mode === "multiple" && maxSelections < 2)
  ) {
    return NextResponse.json(
      {
        error:
          "Single-choice positions allow one selection; multiple-choice positions require a limit of at least two",
      },
      { status: 400 },
    );
  }

  if (typeof allowApplications !== "boolean") {
    return NextResponse.json(
      { error: "allow_applications must be a boolean" },
      { status: 400 },
    );
  }

  let applicationStartTime: Date | null = null;
  let applicationEndTime: Date | null = null;

  if (allowApplications) {
    if (
      typeof applicationStartValue !== "string" ||
      typeof applicationEndValue !== "string"
    ) {
      return NextResponse.json(
        { error: "Application start and end times are required" },
        { status: 400 },
      );
    }

    applicationStartTime = new Date(applicationStartValue);
    applicationEndTime = new Date(applicationEndValue);

    if (
      Number.isNaN(applicationStartTime.getTime()) ||
      Number.isNaN(applicationEndTime.getTime())
    ) {
      return NextResponse.json(
        { error: "Application times must be valid dates" },
        { status: 400 },
      );
    }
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

    const electionDetails = await pool.query(
      `select creator_id, start_time from elections where id = $1 and creator_id = $2`,
      [electionId?.trim(), userId?.trim()],
    );

    if (electionDetails.rowCount === 0) {
      return NextResponse.json(
        {
          error: "You are not authorized to view positions for this election",
        },
        {
          status: 403,
        },
      );
    }

    const now = new Date();
    const startTime = new Date(electionDetails.rows[0].start_time);

    if (now >= startTime) {
      return NextResponse.json(
        { error: "Cannot add positions after the election has started" },
        { status: 400 },
      );
    }

    if (
      allowApplications &&
      applicationStartTime &&
      applicationEndTime &&
      (applicationStartTime >= applicationEndTime ||
        applicationEndTime >= startTime ||
        applicationStartTime.getTime() < now.getTime() - 60_000 ||
        applicationEndTime.getTime() < now.getTime() - 60_000)
    ) {
      return NextResponse.json(
        {
          error:
            "Application times cannot be in the past, must end after they start, and must close before the election starts",
        },
        { status: 400 },
      );
    }

    const { rowCount } = await pool.query(
      `SELECT id FROM positions WHERE election_id = $1 AND lower(title) = lower($2)`,
      [electionId?.trim(), title],
    );

    if ((rowCount ?? 0) > 0) {
      return NextResponse.json(
        {
          error: "Position title already exists for this election",
        },
        {
          status: 400,
        },
      );
    }

    const { rowCount: electionRowCount } = await pool.query(
      `SELECT id FROM elections where creator_id = $1 and id = $2`,
      [userId?.trim(), electionId?.trim()],
    );

    if ((electionRowCount ?? 0) === 0) {
      return NextResponse.json(
        {
          error: "You are not authorized to create positions for this election",
        },
        {
          status: 403,
        },
      );
    }

    const { rows: orderRows } = await pool.query(
      "SELECT COALESCE(MAX(display_order), 0) + 1 AS next_order FROM positions WHERE election_id = $1",
      [electionId?.trim()],
    );
    const nextOrder = Number(orderRows[0]?.next_order ?? 1);

    const { rows } = await pool.query(CREATE_POSITION_QUERY, [
      electionId?.trim(),
      title,
      description,
      nextOrder,
      mode,
      maxSelections,
      allowApplications,
      applicationStartTime,
      applicationEndTime,
    ]);

    revalidateTag(`election-positions-${electionId?.trim()}`, {
      expire: 0,
    });

    return NextResponse.json(
      {
        message: "Position created successfully",
        position: rows[0],
      },
      {
        status: 201,
      },
    );
  } catch (err) {
    console.log(err);
    return NextResponse.json(
      {
        error: "Unable to create election position",
      },
      {
        status: 500,
      },
    );
  }
});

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

  const userId = req.auth.user.id;
  const { electionId } = await params;

  if (
    !electionId?.trim() ||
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

    const { rowCount } = await pool.query(GET_USER_EXISTS_IN_ELECTION_QUERY, [
      userId?.trim(),
      electionId?.trim(),
    ]);

    if ((rowCount ?? 0) === 0) {
      return NextResponse.json(
        {
          error: "You are not authorized to view positions for this election",
        },
        {
          status: 403,
        },
      );
    }

    const positionsData = await pool.query(GET_ALL_POSITIONS_QUERY, [
      electionId?.trim(),
    ]);

    return NextResponse.json(
      {
        positions: positionsData.rows,
      },
      {
        status: 200,
      },
    );
  } catch (err) {
    console.log(err);
    return NextResponse.json(
      {
        error: "Unable to fetch election positions",
      },
      {
        status: 500,
      },
    );
  }
});

export const PATCH = auth(async (req, { params }) => {
  if (!req.auth || !req.auth.user) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  const userId = req.auth.user.id;
  const { electionId } = await params;

  if (
    !electionId?.trim() ||
    !UUID_REGEX.test(electionId?.trim()) ||
    !userId?.trim() ||
    !UUID_REGEX.test(userId?.trim())
  ) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const orderedIds: unknown = body?.orderedIds;

  if (
    !Array.isArray(orderedIds) ||
    orderedIds.length === 0 ||
    !orderedIds.every(
      (id) => typeof id === "string" && UUID_REGEX.test(id.trim()),
    )
  ) {
    return NextResponse.json(
      { error: "Invalid position order list" },
      { status: 400 },
    );
  }

  const cleanIds = orderedIds.map((id: string) => id.trim());

  try {
    const existingUser = await pool.query(
      "SELECT id, is_verified FROM users WHERE id = $1",
      [userId.trim()],
    );

    if (existingUser.rowCount === 0) {
      return NextResponse.json(
        { error: "Unauthorized Access" },
        { status: 400 },
      );
    }

    if (!existingUser.rows[0].is_verified) {
      return NextResponse.json(
        { error: "Email not verified" },
        { status: 401 },
      );
    }

    const electionDetails = await pool.query(
      "SELECT creator_id, start_time, end_time FROM elections WHERE id = $1 AND creator_id = $2",
      [electionId.trim(), userId.trim()],
    );

    if (electionDetails.rowCount === 0) {
      return NextResponse.json(
        { error: "You are not authorized to reorder positions" },
        { status: 403 },
      );
    }

    const now = new Date();
    const startTime = new Date(electionDetails.rows[0].start_time);
    const endTime = new Date(electionDetails.rows[0].end_time);

    if (now >= startTime) {
      return NextResponse.json(
        {
          error:
            now > endTime
              ? "Cannot reorder positions after the election has ended"
              : "Cannot reorder positions after the election has started",
        },
        { status: 400 },
      );
    }

    await pool.query(
      `UPDATE positions AS p
       SET display_order = v.new_order,
           updated_at = NOW()
       FROM (
         SELECT id::uuid, ord::int AS new_order
         FROM UNNEST($1::uuid[]) WITH ORDINALITY AS t(id, ord)
       ) AS v
       WHERE p.id = v.id
         AND p.election_id = $2`,
      [cleanIds, electionId.trim()],
    );

    revalidateTag(`election-positions-${electionId.trim()}`, {
      expire: 0,
    });

    return NextResponse.json(
      { message: "Positions reordered successfully" },
      { status: 200 },
    );
  } catch (err) {
    console.log(err);
    return NextResponse.json(
      { error: "Unable to reorder positions" },
      { status: 500 },
    );
  }
});
