import crypto from "crypto";
import { cookies } from "next/headers";
import { db } from "../../prisma/db";

export type SessionRole = "USER" | "ADMIN" | "SUPER_ADMIN";

export interface SessionUser {
  id: number;
  name: string | null;
  email: string;
  role: SessionRole;
  isActive: boolean;
}

export interface SessionPayload {
  userId: number;
  role: SessionRole;
  exp: number;
}

type RoleRow = {
  id: number;
  code: string;
};

export const SESSION_COOKIE_NAME = "portal_session";
export const ROLE_COOKIE_NAME = "portal_role";
export const DEFAULT_TTL_SECONDS = 60 * 60 * 8;

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "dev-only-insecure-session-secret-change-me";
  }
  throw new Error("SESSION_SECRET wajib dikonfigurasi di environment produksi.");
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64");
}

function isSessionRole(value: unknown): value is SessionRole {
  return value === "USER" || value === "ADMIN" || value === "SUPER_ADMIN";
}

export function createSessionToken(
  userId: number | string,
  role: SessionRole,
  ttlSeconds = DEFAULT_TTL_SECONDS
): string {
  const numericId = Number(userId);
  const payload: SessionPayload = {
    userId: numericId,
    role,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };

  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(encodedPayload)
    .digest();

  return `${encodedPayload}.${toBase64Url(signature)}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  let expectedSig: Buffer;
  let actualSig: Buffer;
  try {
    expectedSig = crypto
      .createHmac("sha256", getSecret())
      .update(encodedPayload)
      .digest();
    actualSig = fromBase64Url(encodedSig);
  } catch {
    return null;
  }

  if (expectedSig.length !== actualSig.length) return null;
  if (!crypto.timingSafeEqual(expectedSig, actualSig)) return null;

  try {
    const parsed = JSON.parse(
      fromBase64Url(encodedPayload).toString("utf8")
    ) as Partial<SessionPayload>;

    const userId = Number(parsed.userId);
    if (
      !Number.isInteger(userId) ||
      userId <= 0 ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Math.floor(Date.now() / 1000) ||
      !isSessionRole(parsed.role)
    ) {
      return null;
    }

    return { userId, role: parsed.role, exp: parsed.exp };
  } catch {
    return null;
  }
}

async function resolveRoleFromUser(user: Record<string, unknown>): Promise<SessionRole | null> {
  const rawRole = user.role;
  if (typeof rawRole === "string") {
    const code = rawRole.trim().toUpperCase();
    if (isSessionRole(code)) return code;
  } else if (rawRole && typeof rawRole === "object") {
    const code = String((rawRole as { code?: unknown }).code ?? "")
      .trim()
      .toUpperCase();
    if (isSessionRole(code)) return code;
  }

  const roleId = user.roleId;
  if (typeof roleId === "number" && Number.isInteger(roleId) && roleId > 0) {
    const roleRecord = (await db.orm.public.Role
      .where({ id: roleId })
      .first()) as RoleRow | null | undefined;
    const code = String(roleRecord?.code ?? "").trim().toUpperCase();
    if (isSessionRole(code)) return code;
  }

  return null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);

  if (!payload) {
    return null;
  }

  try {
    const user = await db.orm.public.User.where({ id: payload.userId }).first();
    if (!user) return null;

    const userRecord = user as unknown as Record<string, unknown>;
    const isActive = userRecord.isActive !== false;
    if (!isActive) return null;

    const role = await resolveRoleFromUser(userRecord);
    if (!role) return null;

    return {
      id: Number(userRecord.id),
      name: (userRecord.name as string | null | undefined) ?? null,
      email: String(userRecord.email ?? ""),
      role,
      isActive,
    };
  } catch {
    return null;
  }
}