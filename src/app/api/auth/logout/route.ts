import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ ok: true });

  const clearOptions = {
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  };

  response.cookies.set("portal_session", "", {
    ...clearOptions,
    httpOnly: true,
  });

  response.cookies.set("portal_role", "", {
    ...clearOptions,
    httpOnly: false,
  });

  return response;
}