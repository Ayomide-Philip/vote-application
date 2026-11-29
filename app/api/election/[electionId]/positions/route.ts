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

  if (
    title?.trim() &&
    (title?.trim()?.length < 3 || title?.trim()?.length > 100)
  ) {
    return NextResponse.json(
      {
        error: "Title must be between 3 and 100 characters",
      },
      {
        status: 400,
      },
    );
  }

  if (
    description?.trim() &&
    (description?.trim()?.length < 0 || description?.trim()?.length > 255)
  ) {
    return NextResponse.json(
      {
        error: "Description must be between 0 and 255 characters",
      },
      {
        status: 400,
      },
    );
  }

  if (display_order && (display_order < 1 || display_order > 100)) {
    return NextResponse.json(
      {
        error: "Display order must be between 1 and 100",
      },
      {
        status: 400,
      },
    );
  }
});
