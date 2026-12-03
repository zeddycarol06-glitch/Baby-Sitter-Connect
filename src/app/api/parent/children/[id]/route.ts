import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { HttpError, readJson, withRoute } from "@/server/http";
import { toChild } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

const EDITABLE_FIELDS = [
  "firstName",
  "lastName",
  "dateOfBirth",
  "specialNeeds",
  "notes",
  "avatarColor",
] as const;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const { id } = await params;
    const body = (await readJson(request)) as Record<string, unknown>;

    const existing = await getPrisma().child.findFirst({
      where: { id, parentId: user.id },
    });
    if (!existing) throw new HttpError("Child not found", 404);

    const data: Record<string, string | string[]> = {};
    for (const field of EDITABLE_FIELDS) {
      const value = body[field];
      if (typeof value === "string") data[field] = value;
    }
    if (Array.isArray(body.allergies)) {
      data.allergies = body.allergies.filter(
        (value): value is string => typeof value === "string",
      );
    }

    const child = await getPrisma().child.update({ where: { id }, data });
    return NextResponse.json(toChild(child));
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const { id } = await params;

    const existing = await getPrisma().child.findFirst({
      where: { id, parentId: user.id },
    });
    if (!existing) throw new HttpError("Child not found", 404);

    await getPrisma().child.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  });
}
