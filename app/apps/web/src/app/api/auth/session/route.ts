import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie, SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/server/auth";
import { jsonError } from "@/server/api";
import { AppError } from "@/lib/error";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { idToken?: string };
    if (!body.idToken) {
      throw new AppError("VALIDATION_ERROR", "idToken is required.");
    }
    const cookie = await createSessionCookie(body.idToken);
    if (!cookie) {
      throw new AppError(
        "MISSING_CONFIGURATION",
        "Firebase Admin is not configured. Add server-side Firebase credentials to set up sessions."
      );
    }
    const response = NextResponse.json({ data: { ok: true } });
    response.cookies.set(SESSION_COOKIE_NAME, cookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return response;
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE() {
  const response = NextResponse.json({ data: { ok: true } });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
