import { NextResponse, type NextRequest } from "next/server";
import { findSitterForUser, requireUser } from "@/server/auth";
import { HttpError, withRoute } from "@/server/http";
import { getPrisma } from "@/server/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const { id } = await params;
    const booking = await getPrisma().booking.findUnique({ where: { id } });
    if (!booking) throw new HttpError("Booking not found", 404);

    const isParent = user.role === "parent" && booking.parentId === user.id;
    let isSitter = false;
    if (user.role === "sitter") {
      const sitter = await findSitterForUser(user.id);
      isSitter = Boolean(sitter && booking.sitterId === sitter.id);
    }
    if (!isParent && !isSitter) {
      throw new HttpError("You don't have access to this booking", 403);
    }
    if (!booking.commissionCollectedAt) {
      throw new HttpError("Contact details unlock after the commission is collected", 403);
    }

    const counterpartyId = isParent ? booking.sitterUserId : booking.parentId;
    const counterparty = await getPrisma().user.findUnique({ where: { id: counterpartyId } });
    if (!counterparty) throw new HttpError("Contact details not found", 404);

    return NextResponse.json({
      name: isParent ? booking.sitterName : booking.parentName,
      email: counterparty.email,
      phone: counterparty.phone ?? undefined,
    });
  });
}
