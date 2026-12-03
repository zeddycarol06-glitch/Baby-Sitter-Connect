import { NextResponse, type NextRequest } from "next/server";
import { format } from "date-fns";
import { requireUser } from "@/server/auth";
import { withRoute } from "@/server/http";
import { toBooking, toNumber, toSitterProfile } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const prisma = getPrisma();
    const today = format(new Date(), "yyyy-MM-dd");

    const [upcoming, activeChildren, unreadMessages, totalSpent, parentBookings, recommended] =
      await Promise.all([
        prisma.booking.findMany({
          where: {
            parentId: user.id,
            date: { gte: today },
            status: { in: ["pending", "accepted", "paid"] },
          },
          orderBy: [{ date: "asc" }, { startTime: "asc" }],
        }),
        prisma.child.count({ where: { parentId: user.id } }),
        prisma.message.count({
          where: {
            read: false,
            senderId: { not: user.id },
            conversation: { participants: { some: { userId: user.id } } },
          },
        }),
        prisma.payment.aggregate({
          where: { parentId: user.id, status: "paid" },
          _sum: { amount: true },
        }),
        prisma.booking.findMany({
          where: { parentId: user.id },
          select: { sitterId: true },
        }),
        prisma.sitterProfile.findMany({
          where: { verified: true },
          orderBy: [{ rating: "desc" }, { reviewCount: "desc" }],
          take: 6,
        }),
      ]);

    const bookedSitterIds = new Set(parentBookings.map((booking) => booking.sitterId));
    const recommendedSitters = recommended
      .filter((sitter) => !bookedSitterIds.has(sitter.id))
      .slice(0, 3);

    return NextResponse.json({
      upcoming: upcoming.map(toBooking),
      activeChildren,
      unreadMessages,
      totalSpent: toNumber(totalSpent._sum.amount),
      recommendedSitters: recommendedSitters.map(toSitterProfile),
    });
  });
}
