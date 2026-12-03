import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { HttpError, readJson, withRoute } from "@/server/http";
import { toChild } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

const CHILD_COLORS = [
  "bg-rose-200 text-rose-800",
  "bg-amber-200 text-amber-900",
  "bg-sky-200 text-sky-900",
  "bg-emerald-200 text-emerald-900",
  "bg-violet-200 text-violet-900",
];

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const children = await getPrisma().child.findMany({
      where: { parentId: user.id },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(children.map(toChild));
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const body = (await readJson(request)) as Record<string, unknown>;
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const dateOfBirth = typeof body.dateOfBirth === "string" ? body.dateOfBirth : "";

    if (!firstName || !dateOfBirth) throw new HttpError("Child details are required", 400);

    const prisma = getPrisma();
    const count = await prisma.child.count({ where: { parentId: user.id } });
    const child = await prisma.child.create({
      data: {
        parentId: user.id,
        firstName,
        lastName: typeof body.lastName === "string" ? body.lastName.trim() : "",
        dateOfBirth,
        allergies: Array.isArray(body.allergies)
          ? body.allergies.filter((value): value is string => typeof value === "string")
          : [],
        specialNeeds: typeof body.specialNeeds === "string" ? body.specialNeeds : undefined,
        notes: typeof body.notes === "string" ? body.notes : undefined,
        avatarColor: CHILD_COLORS[count % CHILD_COLORS.length],
      },
    });

    return NextResponse.json(toChild(child), { status: 201 });
  });
}
