import { auth } from "@/auth";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import pool from "@/server/config/db";
import encryptPassword from "@/server/lib/encrypt";

interface AccountRow {
  fullname: string;
  email: string;
  domain: string;
  image_url: string | null;
  is_verified: boolean | null;
  provider: string | null;
  password: string | null;
}

function isValidImageUrl(value: string): boolean {
  if (value === "") return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const GET = auth(async (req) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json(
      {
        error: "Unauthorized Access",
      },
      {
        status: 401,
      },
    );
  }

  try {
    const { rows } = await pool.query<AccountRow>(
      `SELECT fullname, email, domain, image_url, is_verified, provider
       FROM users WHERE id = $1`,
      [req.auth.user.id],
    );
    if (rows.length === 0) {
      return NextResponse.json(
        {
          error: "Account not found",
        },
        {
          status: 404,
        },
      );
    }
    return NextResponse.json(rows[0], { status: 200 });
  } catch (error) {
    console.error("Unable to load account:", error);
    return NextResponse.json(
      { error: "Unable to load account" },
      { status: 500 },
    );
  }
});

export const PATCH = auth(async (req) => {
  if (!req.auth?.user?.id) {
    return NextResponse.json(
      {
        error: "Unauthorized Access",
      },
      {
        status: 401,
      },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const { fullname, image_url, current_password, new_password } =
    body as Record<string, unknown>;

  const hasProfileUpdate = fullname !== undefined || image_url !== undefined;
  const hasPasswordUpdate = new_password !== undefined && new_password !== "";

  if (!hasProfileUpdate && !hasPasswordUpdate) {
    return NextResponse.json(
      { error: "Provide a profile field or a new password to update." },
      { status: 400 },
    );
  }

  let cleanedFullname: string | undefined;
  if (fullname !== undefined) {
    if (
      typeof fullname !== "string" ||
      fullname.trim().length < 2 ||
      fullname.trim().length > 100
    ) {
      return NextResponse.json(
        { error: "Full name must be between 2 and 100 characters." },
        { status: 400 },
      );
    }
    cleanedFullname = fullname.trim();
  }

  let cleanedImageUrl: string | undefined;
  if (image_url !== undefined) {
    if (
      typeof image_url !== "string" ||
      !isValidImageUrl(image_url.trim()) ||
      image_url.trim().length > 500
    ) {
      return NextResponse.json(
        { error: "Enter a valid http(s) image URL or leave it blank." },
        { status: 400 },
      );
    }
    cleanedImageUrl = image_url.trim();
  }

  try {
    const { rows } = await pool.query<AccountRow>(
      `SELECT fullname, email, domain, image_url, is_verified, provider, password
       FROM users WHERE id = $1`,
      [req.auth.user.id],
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }
    const account = rows[0];

    if (hasPasswordUpdate) {
      if (typeof new_password !== "string" || new_password.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters long." },
          { status: 400 },
        );
      }
      if (account.provider !== "credentials" || !account.password) {
        return NextResponse.json(
          {
            error:
              "Password changes are not available for this sign-in method.",
          },
          { status: 400 },
        );
      }
      if (typeof current_password !== "string" || !current_password) {
        return NextResponse.json(
          { error: "Enter your current password." },
          { status: 400 },
        );
      }
      const matches = await bcrypt.compare(current_password, account.password);
      if (!matches) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 },
        );
      }
    }

    const updated = await pool.query<AccountRow>(
      `UPDATE users
       SET fullname = COALESCE($2, fullname),
           image_url = COALESCE($3, image_url),
           password = COALESCE($4, password)
       WHERE id = $1
       RETURNING fullname, email, domain, image_url, is_verified, provider`,
      [
        req.auth.user.id,
        cleanedFullname ?? null,
        cleanedImageUrl ?? null,
        hasPasswordUpdate
          ? await encryptPassword(new_password as string)
          : null,
      ],
    );

    return NextResponse.json(
      {
        message: "Account updated.",
        account: updated.rows[0],
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Unable to update account:", error);
    return NextResponse.json(
      { error: "Unable to update account" },
      { status: 500 },
    );
  }
});
