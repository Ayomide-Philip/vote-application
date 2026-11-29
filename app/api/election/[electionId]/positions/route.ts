import { auth } from "@/auth";
import { UUID_REGEX } from "@/server/lib/validation";
import { NextResponse } from "next/server";

export const POST = auth(async (req, { params }) => {
  if (!req.auth || !req.auth.user) {
    return NextResponse.json(
      {
        error: "Unauthorized",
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

  const { title, description, display_order } = await req
    .json()
    .catch(() => ({}));

  if (!title?.trim() || !description?.trim() || !display_order) {
    return NextResponse.json(
      {
        error: "Missing required fields",
      },
      {
        status: 400,
      },
    );
  }
});
