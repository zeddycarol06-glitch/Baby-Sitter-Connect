import { NextResponse, type NextRequest } from "next/server";
import { requireUser, findSitterForUser } from "@/server/auth";
import { HttpError, withRoute } from "@/server/http";
import { toBooking } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const { id } = await params;
    const booking = await getPrisma().booking.findUnique({ where: { id } });
    if (!booking) throw new HttpError("Booking not found", 404);

    if (user.role === "parent" && booking.parentId !== user.id) {
      throw new HttpError("Booking not found", 404);
    }
    if (user.role === "sitter") {
      const sitter = await findSitterForUser(user.id);
      if (!sitter || booking.sitterId !== sitter.id) {
        throw new HttpError("Booking not found", 404);
      }
      if (!booking.commissionCollectedAt) {
        throw new HttpError("Booking not found", 404);
      }
    }

    return NextResponse.json(toBooking(booking));
  });
}
