import { SignJWT, jwtVerify } from "jose";
import { getAuthSecret } from "@/server/env";
import type { SessionUser } from "@/types";

export const SESSION_COOKIE = "bs_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export async function encodeSession(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    avatarUrl: user.avatarUrl,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getAuthSecret());
}

export async function decodeSession(value: string | undefined): Promise<SessionUser | null> {
  if (!value) return null;
  try {
    const { payload } = await jwtVerify(value, getAuthSecret(), { algorithms: ["HS256"] });
    const candidate = {
      id: payload.sub,
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      role: payload.role,
      avatarUrl: payload.avatarUrl,
    };
    return isSessionUser(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

export function isSessionUser(value: unknown): value is SessionUser {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.email === "string" &&
    typeof candidate.firstName === "string" &&
    typeof candidate.lastName === "string" &&
    (candidate.role === "parent" || candidate.role === "sitter" || candidate.role === "admin")
  );
}
