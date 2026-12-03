import { NextResponse, type NextRequest } from "next/server";
import type { Availability } from "@/types";
import { HttpError, readJson, withRoute } from "@/server/http";
import { toAvailability } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";
import { requireSitter } from "@/server/auth";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const { id } = await params;
    const slots = await getPrisma().availability.findMany({
      where: { sitterId: id },
      orderBy: { dayOfWeek: "asc" },
    });
    return NextResponse.json(slots.map(toAvailability));
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const { id } = await params;
    const { sitter } = await requireSitter(request);
    if (sitter.id !== id) throw new HttpError("Sitter not found", 404);

    const body = (await readJson(request)) as { availability?: Availability[] };
    if (!Array.isArray(body.availability)) {
      throw new HttpError("Availability is required", 400);
    }

    const prisma = getPrisma();
    const saved = await prisma.$transaction(async (tx) => {
      await tx.availability.deleteMany({ where: { sitterId: sitter.id } });
      await tx.availability.createMany({
        data: body.availability!.map((slot) => ({
          sitterId: sitter.id,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          isAvailable: slot.isAvailable,
        })),
      });
      return tx.availability.findMany({
        where: { sitterId: sitter.id },
        orderBy: { dayOfWeek: "asc" },
      });
    });

    return NextResponse.json(saved.map(toAvailability));
  });
}
