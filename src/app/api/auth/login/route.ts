import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import { loginSchema } from "@/schemas/auth";
import {
  findUserByEmail,
  toSessionUser as toDemoSessionUser,
} from "@/lib/auth/demo-users";
import { encodeSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { toSessionUser } from "@/server/mappers";
import { mocksEnabled } from "@/server/mode";
import { getPrisma } from "@/server/prisma";
import type { ApiErrorBody, SessionUser } from "@/types";

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ApiErrorBody>({ message: "Invalid request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<ApiErrorBody>(
      { message: "Please check the form and try again" },
      { status: 400 },
    );
  }

  let sessionUser: SessionUser | null = null;

  if (mocksEnabled()) {
    const user = findUserByEmail(parsed.data.email);
    if (!user || user.password !== parsed.data.password) {
      return NextResponse.json<ApiErrorBody>(
        { message: "Email or password is incorrect" },
        { status: 401 },
      );
    }
    sessionUser = toDemoSessionUser(user);
  } else {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });

    if (!user?.passwordHash || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json<ApiErrorBody>(
        { message: "Email or password is incorrect" },
        { status: 401 },
      );
    }
    if (user.status !== "active") {
      return NextResponse.json<ApiErrorBody>(
        { message: "This account is not active. Contact support for help." },
        { status: 403 },
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    });
    sessionUser = toSessionUser(user);
  }

  const response = NextResponse.json({ user: sessionUser });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: await encodeSession(sessionUser),
    ...sessionCookieOptions(),
  });
  return response;
}
