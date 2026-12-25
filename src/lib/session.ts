import { cookies } from "next/headers";
import { db } from "../../prisma/db"; 

export interface SessionUser {
  id: number;
  name: string | null;
  email: string;
  role: "USER" | "ADMIN" | "SUPER_ADMIN";
  isActive: boolean;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const rawId = cookieStore.get("portal_session")?.value;
  const userId = Number(rawId);

  if (!rawId || !Number.isInteger(userId) || userId <= 0) {
    return null;
  }

  try {
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user || user.isActive === false) {
      return null;
    }

    return {
      id: user.id,
      name: user.name ?? null,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };
  } catch {
    return null;
  }
}