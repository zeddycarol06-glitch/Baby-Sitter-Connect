import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";
import { registerSchema } from "@/schemas/auth";
import {
  addRegisteredUser,
  findUserByEmail,
  toSessionUser as toDemoSessionUser,
} from "@/lib/auth/demo-users";
import { encodeSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";
import { toSessionUser } from "@/server/mappers";
import { mocksEnabled } from "@/server/mode";
import { getPrisma } from "@/server/prisma";
import type { ApiErrorBody, Role, SessionUser } from "@/types";

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ApiErrorBody>({ message: "Invalid request body" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    return NextResponse.json<ApiErrorBody>(
      { message: "Please check the highlighted fields", fieldErrors },
      { status: 400 },
    );
  }

  const role: Exclude<Role, "admin"> = parsed.data.role;
  let sessionUser: SessionUser;

  if (mocksEnabled()) {
    if (findUserByEmail(parsed.data.email)) {
      return NextResponse.json<ApiErrorBody>(
        { message: "An account with this email already exists" },
        { status: 409 },
      );
    }

    const user = {
      id: `usr_${role}_${Date.now().toString(36)}`,
      email: parsed.data.email,
      password: parsed.data.password,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      role,
      phone: parsed.data.phone,
    };

    addRegisteredUser(user);
    sessionUser = toDemoSessionUser(user);
  } else {
    const prisma = getPrisma();
    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json<ApiErrorBody>(
        { message: "An account with this email already exists" },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        role,
        phone: parsed.data.phone,
        emailVerified: false,
        ...(role === "parent"
          ? {
              parentProfile: {
                create: {
                  address: "",
                  city: "",
                  state: "",
                  zip: "",
                  emergencyContactName: "",
                  emergencyContactPhone: "",
                },
              },
            }
          : {
              sitterProfile: {
                create: {
                  displayName: `${parsed.data.firstName} ${parsed.data.lastName}`,
                  headline: "New to BabySitter Connect",
                  bio: "Tell families about your experience, your approach to care, and what a day with you looks like.",
                  city: "",
                  state: "",
                  hourlyRate: 20,
                  currency: "USD",
                  photoUrl: "",
                },
              },
            }),
      },
    });

    sessionUser = toSessionUser(user);
  }

  const response = NextResponse.json({ user: sessionUser }, { status: 201 });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: await encodeSession(sessionUser),
    ...sessionCookieOptions(),
  });
  return response;
}
