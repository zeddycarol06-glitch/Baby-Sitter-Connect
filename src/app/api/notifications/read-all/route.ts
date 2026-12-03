import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/server/auth";
import { withRoute } from "@/server/http";
import { getPrisma } from "@/server/prisma";

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    await getPrisma().notification.updateMany({
      where: { userId: user.id, read: false },
      data: { read: true },
    });
    return NextResponse.json({ ok: true });
  });
}
