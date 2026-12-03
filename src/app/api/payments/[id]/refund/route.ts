import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { HttpError, withRoute } from "@/server/http";
import { toPayment } from "@/server/mappers";
import { notify } from "@/server/notifications";
import { refundPayment } from "@/server/payments";
import { getPrisma } from "@/server/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    await requireUser(request, "admin");
    const { id } = await params;
    const payment = await getPrisma().payment.findUnique({ where: { id } });
    if (!payment) throw new HttpError("Payment not found", 404);

    const refunded = await refundPayment(payment);

    await getPrisma().booking.update({
      where: { id: refunded.bookingId },
      data: { status: "cancelled" },
    });

    await notify({
      userId: refunded.parentId,
      title: "Refund issued",
      body: `$${Number(refunded.amount).toFixed(2)} has been refunded to your card.`,
      type: "payment",
      href: "/parent/payments",
    });

    return NextResponse.json(toPayment(refunded));
  });
}
