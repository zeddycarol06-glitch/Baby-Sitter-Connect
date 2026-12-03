import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripeWebhookSecret } from "@/server/env";
import { fulfillCheckoutSession, getStripe, markCheckoutFailed } from "@/server/payments";

export const runtime = "nodejs";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ message: "Missing Stripe signature" }, { status: 400 });
  }

  const payload = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, getStripeWebhookSecret());
  } catch (error) {
    console.error("[stripe] webhook signature verification failed", error);
    return NextResponse.json({ message: "Invalid Stripe signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await fulfillCheckoutSession(event.data.object);
        break;
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired":
        await markCheckoutFailed(event.data.object);
        break;
      default:
        break;
    }
  } catch (error) {
    console.error(`[stripe] failed to process ${event.type}`, error);
    return NextResponse.json({ message: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
