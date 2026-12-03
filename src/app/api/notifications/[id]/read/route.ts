import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { HttpError, withRoute } from "@/server/http";
import { toNotification } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const { id } = await params;
    const prisma = getPrisma();
    const existing = await prisma.notification.findFirst({ where: { id, userId: user.id } });
    if (!existing) throw new HttpError("Notification not found", 404);

    const notification = await prisma.notification.update({
      where: { id },
      data: { read: true },
    });
    return NextResponse.json(toNotification(notification));
  });
}
