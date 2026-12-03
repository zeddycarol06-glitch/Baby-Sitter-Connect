import type { BookingStatus, Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { findSitterForUser, requireUser } from "@/server/auth";
import { HttpError, readJson, withRoute } from "@/server/http";
import { toBooking } from "@/server/mappers";
import { notify } from "@/server/notifications";
import { refundPayment } from "@/server/payments";
import { getPrisma } from "@/server/prisma";

const ALLOWED: BookingStatus[] = ["pending", "accepted", "paid", "completed", "cancelled"];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const { id } = await params;
    const body = (await readJson(request)) as { status?: BookingStatus; reason?: string };
    if (!body.status || !ALLOWED.includes(body.status)) {
      throw new HttpError("Choose a valid booking status", 400);
    }

    const prisma = getPrisma();
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new HttpError("Booking not found", 404);

    if (user.role === "sitter") {
      const sitter = await findSitterForUser(user.id);
      if (!sitter || booking.sitterId !== sitter.id) {
        throw new HttpError("This booking does not belong to you", 403);
      }
    } else if (user.role === "parent") {
      if (booking.parentId !== user.id) {
        throw new HttpError("This booking does not belong to you", 403);
      }
    }

    if ((body.status === "accepted" || body.status === "paid") && !booking.commissionCollectedAt) {
      throw new HttpError("Platform commission must be collected first", 403);
    }

    const data: Prisma.BookingUpdateInput = { status: body.status };
    if (body.status === "cancelled") {
      data.cancellationReason = body.reason?.trim() || "Cancelled by user";
    }

    const updated = await prisma.booking.update({ where: { id }, data });

    if (body.status === "accepted") {
      await notify({
        userId: updated.parentId,
        title: `${updated.sitterName} accepted your booking`,
        body: `${updated.date} at ${updated.startTime}. Confirm the spot — your commission is already held.`,
        type: "booking",
        href: `/parent/bookings/${updated.id}`,
      });
    }

    if (body.status === "cancelled") {
      const payment = await prisma.payment.findUnique({ where: { bookingId: updated.id } });
      if (payment?.status === "paid") {
        try {
          await refundPayment(payment);
        } catch (error) {
          console.error("[bookings] refund on cancellation failed", error);
        }
      }
      await notify({
        userId: user.role === "parent" ? updated.sitterUserId : updated.parentId,
        title: "A booking was cancelled",
        body: `${updated.childNames.join(" & ")} on ${updated.date} — ${
          updated.cancellationReason ?? "Cancelled"
        }`,
        type: "booking",
        href: user.role === "parent" ? "/sitter/requests" : `/parent/bookings/${updated.id}`,
      });
    }

    if (body.status === "completed") {
      await notify({
        userId: updated.parentId,
        title: "How was your booking?",
        body: `Leave a review for ${updated.sitterName} to help other families.`,
        type: "system",
        href: "/parent/bookings",
      });
    }

    return NextResponse.json(toBooking(updated));
  });
}
