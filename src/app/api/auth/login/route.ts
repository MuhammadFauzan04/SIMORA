import { NextRequest, NextResponse } from "next/server";
import { db } from "../../../../../prisma/db";
import { verifyPassword } from "../../../../lib/password";

const ROLE_HOME: Record<string, string> = {
  USER: "/user/dashboard",
  ADMIN: "/admin",
  SUPER_ADMIN: "/super-admin",
};

type RoleRow = {
  id: number;
  code: string;
};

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
        { error: "Email atau kata sandi salah" },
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

    let roleCode = "";
    if (typeof userWithRole.role === "string") {
      roleCode = userWithRole.role.toUpperCase();
    } else if (userWithRole.role && typeof userWithRole.role === "object") {
      roleCode = String(userWithRole.role.code ?? "").toUpperCase();
    }

    if (!roleCode && userWithRole.roleId != null) {
      const roleRecord = (await db.orm.public.Role
        .where({ id: userWithRole.roleId })
        .first()) as RoleRow | null | undefined;
      roleCode = String(roleRecord?.code ?? "").toUpperCase();
    }

    if (!roleCode) {
      return NextResponse.json(
        { error: "Role akun tidak ditemukan" },
        { status: 403 }
      );
    }

    if (requestedRole && roleCode !== requestedRole) {
      return NextResponse.json(
        { error: "Peran akun tidak sesuai" },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: roleCode,
      },
      redirectTo: ROLE_HOME[roleCode] ?? "/user/dashboard",
    });

    response.cookies.set("portal_session", String(user.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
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