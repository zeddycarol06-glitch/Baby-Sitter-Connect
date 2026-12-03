import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { HttpError, readJson, withRoute } from "@/server/http";
import { toBooking, toPayment } from "@/server/mappers";
import { fulfillCheckoutSession, retrieveCheckoutSession } from "@/server/payments";
import { getPrisma } from "@/server/prisma";

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const body = (await readJson(request)) as { sessionId?: string };
    if (!body.sessionId) throw new HttpError("Checkout session is required", 400);

    const session = await retrieveCheckoutSession(body.sessionId);
    const paymentId = session.metadata?.paymentId;
    if (!paymentId) throw new HttpError("Checkout session is not valid", 400);

    const prisma = getPrisma();
    const existing = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!existing || existing.parentId !== user.id) {
      throw new HttpError("Payment not found", 404);
    }

    if (session.payment_status !== "paid") {
      throw new HttpError("Payment has not been completed yet", 400);
    }

    await fulfillCheckoutSession(session);

    const [payment, booking] = await Promise.all([
      prisma.payment.findUniqueOrThrow({ where: { id: paymentId } }),
      prisma.booking.findUniqueOrThrow({ where: { id: existing.bookingId } }),
    ]);

    return NextResponse.json({ payment: toPayment(payment), booking: toBooking(booking) });
  });
}
