import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../../prisma/db";
import { verifyPassword } from "../../../../lib/password";
import {
  createSessionToken,
  DEFAULT_TTL_SECONDS,
  ROLE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "../../../../lib/session";

const ROLE_HOME = {
  USER: "/user/dashboard",
  ADMIN: "/admin",
  SUPER_ADMIN: "/super-admin",
} as const;

type RoleCode = keyof typeof ROLE_HOME;

type RoleRow = {
  id: number;
  code: string;
};

function isRoleCode(value: string): value is RoleCode {
  return value === "USER" || value === "ADMIN" || value === "SUPER_ADMIN";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const identifier = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const requestedRole = body.role
      ? String(body.role).trim().toUpperCase()
      : undefined;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email atau username dan kata sandi wajib diisi" },
        { status: 400 }
      );
    }

    let user = await db.orm.public.User.where({ email: identifier }).first();
    if (!user) {
      user = await db.orm.public.User.where({ username: identifier }).first();
    }

    if (!user || !verifyPassword(password, user.password)) {
      return NextResponse.json(
        { error: "Email atau username dan kata sandi salah" },
        { status: 401 }
      );
    }

    if (user.isActive === false) {
      return NextResponse.json(
        { error: "Akun Anda sedang nonaktif. Hubungi administrator." },
        { status: 403 }
      );
    }

    const userWithRole = user as typeof user & {
      roleId?: number | null;
      role?: string | { code?: string } | null;
    };

    let rawRoleCode = "";
    if (typeof userWithRole.role === "string") {
      rawRoleCode = userWithRole.role.trim().toUpperCase();
    } else if (userWithRole.role && typeof userWithRole.role === "object") {
      rawRoleCode = String(userWithRole.role.code ?? "").trim().toUpperCase();
    }

    if (!rawRoleCode && userWithRole.roleId != null) {
      const roleRecord = (await db.orm.public.Role
        .where({ id: userWithRole.roleId })
        .first()) as RoleRow | null | undefined;
      rawRoleCode = String(roleRecord?.code ?? "").trim().toUpperCase();
    }

    if (!rawRoleCode || !isRoleCode(rawRoleCode)) {
      return NextResponse.json(
        { error: "Role akun tidak ditemukan atau tidak valid" },
        { status: 403 }
      );
    }

    if (requestedRole && rawRoleCode !== requestedRole) {
      return NextResponse.json(
        {
          error:
            requestedRole === "ADMIN"
              ? "Akun ini tidak memiliki akses Admin"
              : "Peran akun tidak sesuai",
        },
        { status: 403 }
      );
    }

    const isAdmin = rawRoleCode === "ADMIN" || rawRoleCode === "SUPER_ADMIN";
    const redirectTo = ROLE_HOME[rawRoleCode];

    const response = NextResponse.json({
      success: true,
      isAdmin,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: rawRoleCode,
        isAdmin,
      },
      redirectTo,
    });

    const sessionToken = createSessionToken(user.id, rawRoleCode);

    const isHttps =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    const cookieOptions = {
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production" && isHttps,
      path: "/",
      maxAge: DEFAULT_TTL_SECONDS,
    };

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      ...cookieOptions,
      httpOnly: true,
    });

    response.cookies.set(ROLE_COOKIE_NAME, rawRoleCode, {
      ...cookieOptions,
      httpOnly: false,
    });

    return response;
  } catch (error) {
    console.error("Login gagal:", error);
    return NextResponse.json(
      { error: "Database tidak tersedia. Periksa konfigurasi DATABASE_URL." },
      { status: 500 }
    );
  }
}