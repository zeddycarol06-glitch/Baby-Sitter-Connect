import { NextResponse, type NextRequest } from "next/server";
import { findSitterForUser, requireUser } from "@/server/auth";
import { HttpError, readJson, withRoute } from "@/server/http";
import { toBooking } from "@/server/mappers";
import { notify } from "@/server/notifications";
import { getPrisma } from "@/server/prisma";

export async function POST(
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
      throw new HttpError("Only the parent or sitter on this booking can sign", 403);
    }
    if (!booking.commissionCollectedAt) {
      throw new HttpError("Signing unlocks after the platform commission is collected", 403);
    }

    const body = (await readJson(request)) as { signerName?: string };
    const signerName = body.signerName?.trim();
    if (!signerName || signerName.length < 2) {
      throw new HttpError("Type your full name to sign", 400);
    }
    if (isParent && booking.signedByParentAt) {
      throw new HttpError("You have already signed this agreement", 400);
    }
    if (isSitter && booking.signedBySitterAt) {
      throw new HttpError("You have already signed this agreement", 400);
    }

    const now = new Date();
    const signedByParentAt = isParent ? now : booking.signedByParentAt;
    const signedBySitterAt = isSitter ? now : booking.signedBySitterAt;

    const updated = await getPrisma().booking.update({
      where: { id },
      data: isParent
        ? { agreementParentName: signerName, signedByParentAt: now }
        : { agreementSitterName: signerName, signedBySitterAt: now },
    });

    if (signedByParentAt && signedBySitterAt) {
      await notify({
        userId: updated.parentId,
        title: "Agreement fully signed",
        body: `You and ${updated.sitterName} have both signed the confidentiality agreement.`,
        type: "system",
        href: `/parent/bookings/${updated.id}`,
      });
      await notify({
        userId: updated.sitterUserId,
        title: "Agreement fully signed",
        body: `You and ${updated.parentName} have both signed the confidentiality agreement.`,
        type: "system",
        href: `/sitter/requests/${updated.id}`,
      });
    } else if (isParent) {
      await notify({
        userId: updated.sitterUserId,
        title: "Parent signed the agreement",
        body: `${updated.parentName} signed the confidentiality agreement for ${updated.date}. Add your signature to finish.`,
        type: "system",
        href: `/sitter/requests/${updated.id}`,
      });
    } else {
      await notify({
        userId: updated.parentId,
        title: "Sitter signed the agreement",
        body: `${updated.sitterName} signed the confidentiality agreement for ${updated.date}. Add your signature to finish.`,
        type: "system",
        href: `/parent/bookings/${updated.id}`,
      });
    }

    return NextResponse.json(toBooking(updated));
  });
}
