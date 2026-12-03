import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { HttpError, withRoute } from "@/server/http";
import { toBooking } from "@/server/mappers";
import { notify } from "@/server/notifications";
import { getPrisma } from "@/server/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const { id } = await params;
    const prisma = getPrisma();
    const booking = await prisma.booking.findUnique({ where: { id } });

    if (!booking || booking.parentId !== user.id) {
      throw new HttpError("Booking not found", 404);
    }
    if (!booking.paymentId || !booking.commissionCollectedAt) {
      throw new HttpError("Commission has not been collected for this booking", 403);
    }
    if (booking.status !== "accepted") {
      throw new HttpError("The sitter needs to accept the request first", 400);
    }

    const updated = await prisma.booking.update({
      where: { id },
      data: { status: "paid" },
    });

    await notify({
      userId: updated.sitterUserId,
      title: "Booking confirmed",
      body: `${updated.parentName} confirmed ${updated.date}. The agreement is ready to sign.`,
      type: "booking",
      href: `/sitter/requests/${updated.id}`,
    });

    return NextResponse.json(toBooking(updated));
  });
}
