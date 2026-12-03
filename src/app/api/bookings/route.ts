import type { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import type { CreateBookingPayload } from "@/types";
import { calculatePrice } from "@/lib/pricing";
import { requireUser } from "@/server/auth";
import { findSitterForUser } from "@/server/auth";
import { HttpError, paginate, parsePageParam, readJson, withRoute } from "@/server/http";
import { toBooking } from "@/server/mappers";
import { getPrisma } from "@/server/prisma";
import { getPlatformSettings } from "@/server/settings";

export async function GET(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request);
    const params = request.nextUrl.searchParams;
    const status = params.get("status");
    const sort = params.get("sort") === "asc" ? "asc" : "desc";
    const page = parsePageParam(params.get("page"), 1);
    const pageSize = parsePageParam(params.get("pageSize"), 20);

    const where: Prisma.BookingWhereInput = {};
    if (user.role === "admin") {
      // Admins can see every booking.
    } else if (user.role === "sitter") {
      const sitter = await findSitterForUser(user.id);
      if (!sitter) {
        return NextResponse.json(paginate([], page, pageSize));
      }
      where.sitterId = sitter.id;
      // Unpaid requests stay hidden from sitters until the commission is collected.
      where.commissionCollectedAt = { not: null };
    } else {
      where.parentId = user.id;
    }

    if (status) {
      const statuses = status.split(",") as Prisma.EnumBookingStatusFilter["in"];
      where.status = { in: statuses };
    }

    const prisma = getPrisma();
    const [total, bookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        orderBy: [{ date: sort }, { startTime: sort }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json({
      data: bookings.map(toBooking),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return withRoute(async () => {
    const user = await requireUser(request, "parent");
    const body = (await readJson(request)) as Partial<CreateBookingPayload>;

    if (!body.sitterId || !body.date || !body.startTime || !body.endTime) {
      throw new HttpError("Please complete all booking details", 400);
    }
    if (body.startTime >= body.endTime) {
      throw new HttpError("End time must be after start time", 400);
    }
    if (!Array.isArray(body.childIds) || body.childIds.length === 0) {
      throw new HttpError("Select at least one child", 400);
    }

    const prisma = getPrisma();
    const [sitter, children, parentProfile, settings] = await Promise.all([
      prisma.sitterProfile.findUnique({ where: { id: body.sitterId } }),
      prisma.child.findMany({
        where: { parentId: user.id, id: { in: body.childIds } },
      }),
      prisma.parentProfile.findUnique({ where: { userId: user.id } }),
      getPlatformSettings(),
    ]);

    if (!sitter) throw new HttpError("Sitter not found", 404);
    if (children.length !== body.childIds.length) {
      throw new HttpError("Select at least one child from your family", 400);
    }

    const price = calculatePrice(
      Number(sitter.hourlyRate),
      body.startTime,
      body.endTime,
      settings.serviceFeeRate,
      settings.commissionRate,
    );
    if (price.hours < 1) {
      throw new HttpError("Bookings must be at least one hour", 400);
    }

    const address =
      body.address?.trim() ||
      [parentProfile?.address, parentProfile?.city, parentProfile?.state, parentProfile?.zip]
        .filter(Boolean)
        .join(", ");

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          parentId: user.id,
          parentName: `${user.firstName} ${user.lastName}`,
          parentAvatarUrl: user.avatarUrl,
          sitterId: sitter.id,
          sitterUserId: sitter.userId,
          sitterName: sitter.displayName,
          childIds: children.map((child) => child.id),
          childNames: children.map((child) => `${child.firstName} ${child.lastName}`.trim()),
          date: body.date!,
          startTime: body.startTime!,
          endTime: body.endTime!,
          hours: price.hours,
          notes: body.notes?.trim() || undefined,
          status: "pending",
          hourlyRate: price.hourlyRate,
          subtotal: price.subtotal,
          serviceFee: price.serviceFee,
          total: price.total,
          address,
        },
      });

      const payment = await tx.payment.create({
        data: {
          bookingId: created.id,
          parentId: user.id,
          parentName: `${user.firstName} ${user.lastName}`,
          sitterId: sitter.id,
          sitterName: sitter.displayName,
          amount: price.total,
          platformFee: Math.round((price.serviceFee + price.commission) * 100) / 100,
          sitterEarnings: price.sitterEarnings,
          commissionRate: settings.commissionRate,
          status: "pending",
          method: "card",
        },
      });

      return tx.booking.update({
        where: { id: created.id },
        data: { paymentId: payment.id },
      });
    });

    return NextResponse.json(toBooking(booking), { status: 201 });
  });
}
