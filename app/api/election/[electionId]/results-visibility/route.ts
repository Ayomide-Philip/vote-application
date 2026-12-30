import { auth } from "@/auth";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import pool from "@/server/config/db";
import { UUID_REGEX } from "@/server/lib/validation";

type ResultsVisibility = "REAL_TIME" | "POST_ELECTION";

export const PATCH = auth(async (req, { params }) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json({ error: "Unauthorized Access" }, { status: 401 });
  }

  const { electionId } = await params;
  const cleanId = electionId?.trim();
  if (!cleanId || !UUID_REGEX.test(cleanId)) {
    return NextResponse.json({ error: "Invalid Parameters" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const visibility =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>).results_visibility
      : null;

  if (visibility !== "REAL_TIME" && visibility !== "POST_ELECTION") {
    return NextResponse.json(
      { error: "Results visibility must be REAL_TIME or POST_ELECTION" },
      { status: 400 },
    );
  }

  try {
    const result = await pool.query(
      `UPDATE elections
       SET results_visibility = $3,
           updated_at = NOW()
       WHERE id = $1
         AND creator_id = $2
       RETURNING id`,
      [cleanId, req.auth.user.id, visibility as ResultsVisibility],
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Election not found or admin access required" },
        { status: 404 },
      );
    }

    revalidateTag(`election-${cleanId}`, { expire: 0 });

    return NextResponse.json(
      {
        message:
          visibility === "REAL_TIME"
            ? "Live results are now visible to participants."
            : "Results are now hidden until voting ends.",
        results_visibility: visibility,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Unable to update results visibility:", error);
    return NextResponse.json(
      { error: "Unable to update results visibility" },
      { status: 500 },
    );
  }
});
