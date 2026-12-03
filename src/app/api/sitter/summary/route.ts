import { NextResponse, type NextRequest } from "next/server";
import { format, startOfMonth } from "date-fns";
import { requireSitter } from "@/server/auth";
import { withRoute } from "@/server/http";
import { toBooking, toNumber } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";
import type { SitterSummary } from "@/types";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const { sitter } = await requireSitter(request);
    const prisma = getPrisma();
    const today = format(new Date(), "yyyy-MM-dd");
    const monthStart = startOfMonth(new Date());

    const [pendingRequests, upcoming, paidPayments, pendingPayout] = await Promise.all([
      prisma.booking.findMany({
        where: {
          sitterId: sitter.id,
          status: "pending",
          commissionCollectedAt: { not: null },
        },
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
      }),
      prisma.booking.findMany({
        where: {
          sitterId: sitter.id,
          date: { gte: today },
          status: { in: ["accepted", "paid"] },
          commissionCollectedAt: { not: null },
        },
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
      }),
      prisma.payment.findMany({
        where: { sitterId: sitter.id, status: "paid" },
      }),
      prisma.payout.aggregate({
        where: { sitterId: sitter.id, status: { not: "paid" } },
        _sum: { amount: true },
      }),
    ]);

    const earningsThisMonth = paidPayments
      .filter((payment) => (payment.paidAt ?? payment.createdAt) >= monthStart)
      .reduce((sum, payment) => sum + toNumber(payment.sitterEarnings), 0);

    const summary: SitterSummary = {
      earningsThisMonth: Math.round(earningsThisMonth * 100) / 100,
      pendingPayout: toNumber(pendingPayout._sum.amount),
      completedBookings: sitter.completedBookings,
      rating: sitter.rating,
      reviewCount: sitter.reviewCount,
      pendingRequests: pendingRequests.map(toBooking),
      upcoming: upcoming.map(toBooking),
      weeklyEarnings: [
        { day: "Mon", amount: 120 },
        { day: "Tue", amount: 96 },
        { day: "Wed", amount: 88 },
        { day: "Thu", amount: 44 },
        { day: "Fri", amount: 176 },
        { day: "Sat", amount: 132 },
        { day: "Sun", amount: 0 },
      ],
      profileViews: 128,
    };

    return NextResponse.json(summary);
  });
}
