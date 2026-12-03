import type { Role, SitterProfile, User } from "@prisma/client";
import type { NextRequest } from "next/server";
import { decodeSession, SESSION_COOKIE } from "@/lib/auth/session";
import { HttpError } from "@/server/http";
import { getPrisma } from "@/server/prisma";
import type { SessionUser } from "@/types";

export async function getSessionUser(request: NextRequest): Promise<SessionUser | null> {
  return decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
}

export async function requireSession(request: NextRequest): Promise<SessionUser> {
  const session = await getSessionUser(request);
  if (!session) {
    throw new HttpError("Please sign in to continue", 401);
  }
  return session;
}

export async function requireUser(
  request: NextRequest,
  roles?: Role | Role[],
): Promise<User> {
  const session = await requireSession(request);
  const user = await getPrisma().user.findUnique({ where: { id: session.id } });

  if (!user) {
    throw new HttpError("Your session is no longer valid. Please sign in again.", 401);
  }
  if (user.status !== "active") {
    throw new HttpError("This account is not active. Contact support for help.", 403);
  }

  if (roles) {
    const allowed = Array.isArray(roles) ? roles : [roles];
    if (!allowed.includes(user.role)) {
      throw new HttpError("You don't have access to this resource", 403);
    }
  }

  return user;
}

export async function requireSitter(
  request: NextRequest,
): Promise<{ user: User; sitter: SitterProfile }> {
  const user = await requireUser(request, "sitter");
  const sitter = await getPrisma().sitterProfile.findUnique({ where: { userId: user.id } });
  if (!sitter) {
    throw new HttpError("Sitter profile not found", 404);
  }
  return { user, sitter };
}

export async function findSitterForUser(userId: string): Promise<SitterProfile | null> {
  return getPrisma().sitterProfile.findUnique({ where: { userId } });
}
