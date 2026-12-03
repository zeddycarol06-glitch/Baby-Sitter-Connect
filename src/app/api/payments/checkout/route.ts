import { NextResponse, type NextRequest } from "next/server";
import { CURRENCY } from "@/lib/constants";
import { requireUser } from "@/server/auth";
import { getAppUrl } from "@/server/env";
import { HttpError, readJson, withRoute } from "@/server/http";
import { getStripe } from "@/server/payments";
import { getPrisma } from "@/server/prisma";

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const body = (await readJson(request)) as { bookingId?: string };
    if (!body.bookingId) throw new HttpError("Booking is required", 400);

    const prisma = getPrisma();
    const payment = await prisma.payment.findUnique({
      where: { bookingId: body.bookingId },
      include: { booking: true },
    });
    if (!payment || payment.booking.parentId !== user.id) {
      throw new HttpError("Booking not found", 404);
    }
    if (payment.status === "paid") {
      throw new HttpError("This booking has already been paid", 400);
    }
    if (payment.booking.status === "cancelled") {
      throw new HttpError("This booking was cancelled", 400);
    }

    const origin = getAppUrl(request.nextUrl.origin);
    const amount = Number(payment.amount);
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      customer_email: user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: CURRENCY.toLowerCase(),
            unit_amount: Math.round(amount * 100),
            product_data: {
              name: `Childcare with ${payment.sitterName}`,
              description: `${payment.booking.date} · ${payment.booking.startTime}–${payment.booking.endTime}`,
            },
          },
        },
      ],
      metadata: {
        bookingId: payment.bookingId,
        paymentId: payment.id,
        parentId: payment.parentId,
      },
      payment_intent_data: {
        metadata: {
          bookingId: payment.bookingId,
          paymentId: payment.id,
        },
      },
      success_url: `${origin}/parent/bookings/${payment.bookingId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/parent/bookings/${payment.bookingId}?checkout=cancelled`,
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { stripeSessionId: session.id, status: "pending" },
    });

    if (!session.url) {
      throw new HttpError("Stripe did not return a checkout URL. Please try again.", 502);
    }

    return NextResponse.json({ url: session.url, sessionId: session.id });
  });
}
