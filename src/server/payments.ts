import type { Booking, Payment } from "@prisma/client";
import Stripe from "stripe";
import { getStripeSecretKey } from "@/server/env";
import { HttpError } from "@/server/http";
import { notify } from "@/server/notifications";
import { getPrisma } from "@/server/prisma";

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (stripeClient) return stripeClient;
  stripeClient = new Stripe(getStripeSecretKey());
  return stripeClient;
}

function idFromExpandable(value: string | { id: string } | null): string | undefined {
  if (!value) return undefined;
  return typeof value === "string" ? value : value.id;
}

async function ensureConversation(booking: Booking): Promise<void> {
  const prisma = getPrisma();
  const existing = await prisma.conversation.findUnique({ where: { bookingId: booking.id } });
  if (existing) return;

  await prisma.conversation.create({
    data: {
      bookingId: booking.id,
      participants: {
        create: [{ userId: booking.parentId }, { userId: booking.sitterUserId }],
      },
    },
  });
}

export async function fulfillCheckoutSession(session: Stripe.Checkout.Session): Promise<boolean> {
  const prisma = getPrisma();
  const bookingId = session.metadata?.bookingId;
  const paymentId = session.metadata?.paymentId;

  if (!bookingId && !paymentId) return false;

  const payment = await prisma.payment.findFirst({
    where: paymentId ? { id: paymentId } : { bookingId },
    include: { booking: true },
  });

  if (!payment) return false;
  if (payment.status === "paid") return false;

  const paidAt = new Date();
  const paymentIntentId = idFromExpandable(session.payment_intent);

  let booking = payment.booking;

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "paid",
        paidAt,
        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
      },
    });

    booking = await tx.booking.update({
      where: { id: payment.bookingId },
      data: {
        commissionCollectedAt: payment.booking.commissionCollectedAt ?? paidAt,
      },
    });
  });

  await ensureConversation(booking);

  const firstName = booking.parentName.split(" ")[0] || booking.parentName;
  await notify({
    userId: booking.parentId,
    title: "Payment confirmed",
    body: `Your payment for ${booking.date} with ${booking.sitterName} is confirmed. Sign the confidentiality agreement to unlock contact details.`,
    type: "payment",
    href: `/parent/bookings/${booking.id}`,
  });
  await notify({
    userId: booking.sitterUserId,
    title: `New booking request from ${firstName}`,
    body: `${booking.childNames.join(" & ")} · ${booking.date} · ${booking.hours} hours. The platform commission is collected and your agreement is ready to sign.`,
    type: "booking",
    href: "/sitter/requests",
  });

  return true;
}

export async function markCheckoutFailed(session: Stripe.Checkout.Session): Promise<void> {
  const prisma = getPrisma();
  const paymentId = session.metadata?.paymentId;
  const bookingId = session.metadata?.bookingId;

  const payment = await prisma.payment.findFirst({
    where: paymentId ? { id: paymentId } : bookingId ? { bookingId } : { id: "__missing__" },
  });
  if (!payment || payment.status === "paid") return;

  await prisma.payment.update({ where: { id: payment.id }, data: { status: "failed" } });
  await notify({
    userId: payment.parentId,
    title: "Payment session expired",
    body: "Your checkout session expired before it was completed. You can retry payment from the booking.",
    type: "payment",
    href: `/parent/bookings/${payment.bookingId}`,
  });
}

export async function retrieveCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  return getStripe().checkout.sessions.retrieve(sessionId);
}

export async function refundPayment(payment: Payment): Promise<Payment> {
  const prisma = getPrisma();
  if (payment.status !== "paid") {
    throw new HttpError("Only paid payments can be refunded", 400);
  }

  if (payment.stripePaymentIntentId) {
    try {
      await getStripe().refunds.create({ payment_intent: payment.stripePaymentIntentId });
    } catch (error) {
      console.error("[stripe] refund failed", error);
      throw new HttpError("Stripe could not process the refund. Please try again.", 502);
    }
  } else {
    console.warn(`[payments] Refunding ${payment.id} without a Stripe payment intent (seed data).`);
  }

  return prisma.payment.update({
    where: { id: payment.id },
    data: { status: "refunded", refundedAt: new Date() },
  });
}
