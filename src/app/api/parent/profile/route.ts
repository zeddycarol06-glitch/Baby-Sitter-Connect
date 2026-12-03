import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { readJson, withRoute } from "@/server/http";
import { toParentProfile, toUser } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const prisma = getPrisma();
    const profile =
      (await prisma.parentProfile.findUnique({ where: { userId: user.id } })) ??
      (await prisma.parentProfile.create({ data: { userId: user.id } }));

    return NextResponse.json({ profile: toParentProfile(profile), user: toUser(user) });
  });
}

export async function PATCH(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const body = (await readJson(request)) as Record<string, unknown>;
    const prisma = getPrisma();

    const profileFields = [
      "address",
      "city",
      "state",
      "zip",
      "emergencyContactName",
      "emergencyContactPhone",
      "bio",
    ] as const;
    const profileData = Object.fromEntries(
      profileFields
        .filter((field) => typeof body[field] === "string")
        .map((field) => [field, body[field]]),
    );

    const userData: { firstName?: string; lastName?: string; phone?: string } = {};
    if (typeof body.firstName === "string" && body.firstName.trim()) {
      userData.firstName = body.firstName.trim();
    }
    if (typeof body.lastName === "string" && body.lastName.trim()) {
      userData.lastName = body.lastName.trim();
    }
    if (typeof body.phone === "string") userData.phone = body.phone.trim();

    const [profile, updatedUser] = await prisma.$transaction(async (tx) => {
      await tx.parentProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...profileData },
        update: profileData,
      });
      return Promise.all([
        tx.parentProfile.findUniqueOrThrow({ where: { userId: user.id } }),
        Object.keys(userData).length > 0
          ? tx.user.update({ where: { id: user.id }, data: userData })
          : tx.user.findUniqueOrThrow({ where: { id: user.id } }),
      ]);
    });

    return NextResponse.json({
      profile: toParentProfile(profile),
      user: toUser(updatedUser),
    });
  });
}
