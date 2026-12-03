import { NextResponse, type NextRequest } from "next/server";
import { findSitterForUser, requireUser } from "@/server/auth";
import { withRoute } from "@/server/http";
import { toPayment } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const prisma = getPrisma();

    if (user.role === "admin") {
      const payments = await prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(payments.map(toPayment));
    }

    if (user.role === "sitter") {
      const sitter = await findSitterForUser(user.id);
      if (!sitter) return NextResponse.json([]);
      const payments = await prisma.payment.findMany({
        where: { sitterId: sitter.id },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(payments.map(toPayment));
    }

    const payments = await prisma.payment.findMany({
      where: { parentId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(payments.map(toPayment));
  });
}
