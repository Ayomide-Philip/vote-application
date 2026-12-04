import { auth } from "@/auth";
import { UUID_REGEX } from "@/server/lib/validation";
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
});
