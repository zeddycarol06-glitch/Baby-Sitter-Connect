import { NextResponse, type NextRequest } from "next/server";
import { findSitterForUser, requireUser } from "@/server/auth";
import { withRoute } from "@/server/http";
import { toPayout } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const prisma = getPrisma();

    if (user.role === "admin") {
      const payouts = await prisma.payout.findMany({ orderBy: { createdAt: "desc" } });
      return NextResponse.json(payouts.map(toPayout));
    }

    if (user.role === "sitter") {
      const sitter = await findSitterForUser(user.id);
      if (!sitter) return NextResponse.json([]);
      const payouts = await prisma.payout.findMany({
        where: { sitterId: sitter.id },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(payouts.map(toPayout));
    }

    return NextResponse.json([]);
  });
}
