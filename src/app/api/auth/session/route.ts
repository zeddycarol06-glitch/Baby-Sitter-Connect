import { NextResponse, type NextRequest } from "next/server";
import { decodeSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { mocksEnabled } from "@/server/mode";
import { getPrisma } from "@/server/prisma";
import type { ApiErrorBody } from "@/types";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json<ApiErrorBody>({ message: "Not authenticated" }, { status: 401 });
  }

  if (!mocksEnabled()) {
    const user = await getPrisma().user.findUnique({
      where: { id: session.id },
      select: { status: true },
    });
    if (!user || user.status !== "active") {
      return NextResponse.json<ApiErrorBody>({ message: "Not authenticated" }, { status: 401 });
    }
  }

  return NextResponse.json({ user: session });
}

export async function DELETE(): Promise<NextResponse> {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    ...sessionCookieOptions(),
    maxAge: 0,
  });
  return response;
}
