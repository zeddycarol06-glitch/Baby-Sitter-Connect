import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { withRoute } from "@/server/http";
import { toNotification } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const notifications = await getPrisma().notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(notifications.map(toNotification));
  });
}
