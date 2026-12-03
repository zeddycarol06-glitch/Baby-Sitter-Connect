import { subDays, format } from "date-fns";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import type { Booking as AppBooking } from "../src/types";
import {
  seedAvailability,
  seedBookings,
  seedChildren,
  seedConversations,
  seedMessages,
  seedNotifications,
  seedParentProfiles,
  seedPayments,
  seedPayouts,
  seedReviews,
  seedSettings,
  seedSitters,
  seedUsers,
} from "../src/mocks/seed";

const prisma = new PrismaClient();
const DEMO_PASSWORD = "password123";

function toDate(value: string | undefined | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function resetData(): Promise<void> {
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversationParticipant.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.review.deleteMany();
  await prisma.payout.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.availability.deleteMany();
  await prisma.sitterProfile.deleteMany();
  await prisma.child.deleteMany();
  await prisma.parentProfile.deleteMany();
  await prisma.platformSettings.deleteMany();
  await prisma.user.deleteMany();
}

async function main(): Promise<void> {
  console.log("Resetting demo data…");
  await resetData();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  console.log(`Seeding ${seedUsers.length} users…`);
  await prisma.user.createMany({
    data: seedUsers.map((user) => ({
      id: user.id,
      email: user.email,
      passwordHash,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      phone: user.phone ?? null,
      location: user.location ?? null,
      avatarUrl: user.avatarUrl ?? null,
      status: user.status,
      emailVerified: user.emailVerified,
      createdAt: new Date(user.createdAt),
      lastActiveAt: new Date(user.lastActiveAt),
    })),
  });

  console.log("Seeding parent profiles and children…");
  await prisma.parentProfile.createMany({
    data: seedParentProfiles.map((profile) => ({
      id: profile.id,
      userId: profile.userId,
      address: profile.address,
      city: profile.city,
      state: profile.state,
      zip: profile.zip,
      emergencyContactName: profile.emergencyContactName,
      emergencyContactPhone: profile.emergencyContactPhone,
      bio: profile.bio ?? null,
    })),
  });

  await prisma.child.createMany({
    data: seedChildren.map((child) => ({
      id: child.id,
      parentId: child.parentId,
      firstName: child.firstName,
      lastName: child.lastName,
      dateOfBirth: child.dateOfBirth,
      allergies: child.allergies,
      specialNeeds: child.specialNeeds || null,
      notes: child.notes ?? null,
      avatarColor: child.avatarColor,
    })),
  });

  console.log("Seeding sitters and availability…");
  await prisma.sitterProfile.createMany({
    data: seedSitters.map((sitter) => ({
      id: sitter.id,
      userId: sitter.userId,
      displayName: sitter.displayName,
      headline: sitter.headline,
      bio: sitter.bio,
      city: sitter.city,
      state: sitter.state,
      hourlyRate: sitter.hourlyRate,
      currency: sitter.currency,
      experienceYears: sitter.experienceYears,
      rating: sitter.rating,
      reviewCount: sitter.reviewCount,
      completedBookings: sitter.completedBookings,
      responseTimeHours: sitter.responseTimeHours,
      verified: sitter.verified,
      verificationStatus: sitter.verificationStatus,
      languages: sitter.languages,
      skills: sitter.skills,
      certifications: sitter.certifications ?? [],
      dateOfBirth: sitter.dateOfBirth ?? null,
      photoUrl: sitter.photoUrl,
      coverGradient: sitter.coverGradient,
      joinedAt: new Date(sitter.joinedAt),
    })),
  });

  await prisma.availability.createMany({
    data: seedAvailability.map((slot) => ({
      id: slot.id,
      sitterId: slot.sitterId,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      isAvailable: slot.isAvailable,
    })),
  });

  console.log("Seeding platform settings…");
  await prisma.platformSettings.create({
    data: {
      id: "default",
      commissionRate: seedSettings.commissionRate,
      serviceFeeRate: seedSettings.serviceFeeRate,
      currency: seedSettings.currency,
      payoutSchedule: seedSettings.payoutSchedule,
      supportEmail: seedSettings.supportEmail,
    },
  });

  console.log(`Seeding ${seedBookings.length} bookings…`);
  const existingBookingIds = new Set(seedBookings.map((booking) => booking.id));

  const placeholderInputs = seedReviews
    .filter((review) => !existingBookingIds.has(review.bookingId))
    .map((review) => ({ review, sitter: seedSitters.find((item) => item.id === review.sitterId) }))
    .filter((entry): entry is { review: (typeof seedReviews)[number]; sitter: (typeof seedSitters)[number] } =>
      Boolean(entry.sitter),
    );

  const placeholderBookings: AppBooking[] = placeholderInputs.map(({ review, sitter }, index) => {
    const parent = seedUsers.find((user) => user.id === review.parentId);
    const parentProfile = seedParentProfiles.find((profile) => profile.userId === review.parentId);
    const children = seedChildren.filter((child) => child.parentId === review.parentId);
    const date = format(subDays(new Date(), 40 + index * 7), "yyyy-MM-dd");
    const hourlyRate = sitter.hourlyRate;
    const hours = 2;
    const subtotal = Math.round(hourlyRate * hours * 100) / 100;
    const serviceFee = Math.round(subtotal * seedSettings.serviceFeeRate * 100) / 100;
    const total = Math.round((subtotal + serviceFee) * 100) / 100;

    return {
      id: review.bookingId,
      parentId: review.parentId,
      parentName: review.parentName,
      parentAvatarUrl: review.parentAvatarUrl ?? undefined,
      sitterId: sitter.id,
      sitterUserId: sitter.userId,
      sitterName: sitter.displayName,
      childIds: children.map((child) => child.id),
      childNames: children.map((child) => `${child.firstName} ${child.lastName}`.trim()),
      date,
      startTime: "09:00",
      endTime: "11:00",
      hours,
      notes: undefined,
      status: "completed",
      hourlyRate,
      subtotal,
      serviceFee,
      total,
      address: parentProfile
        ? [parentProfile.address, parentProfile.city, parentProfile.state, parentProfile.zip]
            .filter(Boolean)
            .join(", ")
        : "",
      paymentId: undefined,
      commissionCollectedAt: review.createdAt,
      agreement: {
        version: "2026-11",
        parentName: parent ? `${parent.firstName} ${parent.lastName}` : review.parentName,
        sitterName: sitter.displayName,
        signedByParentAt: review.createdAt,
        signedBySitterAt: review.createdAt,
      },
      cancellationReason: undefined,
      hasReview: true,
      createdAt: review.createdAt,
      updatedAt: review.createdAt,
    };
  });

  const bookingRows = [...seedBookings, ...placeholderBookings].map((booking) => ({
    id: booking.id,
    parentId: booking.parentId,
    parentName: booking.parentName,
    parentAvatarUrl: booking.parentAvatarUrl ?? null,
    sitterId: booking.sitterId,
    sitterUserId: booking.sitterUserId,
    sitterName: booking.sitterName,
    childIds: booking.childIds,
    childNames: booking.childNames,
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
    hours: booking.hours,
    notes: booking.notes ?? null,
    status: booking.status,
    hourlyRate: booking.hourlyRate,
    subtotal: booking.subtotal,
    serviceFee: booking.serviceFee,
    total: booking.total,
    address: booking.address,
    paymentId: booking.paymentId ?? null,
    commissionCollectedAt: toDate(booking.commissionCollectedAt ?? null),
    agreementVersion: booking.agreement?.version ?? "2026-11",
    agreementParentName: booking.agreement?.parentName ?? null,
    agreementSitterName: booking.agreement?.sitterName ?? null,
    signedByParentAt: toDate(booking.agreement?.signedByParentAt ?? null),
    signedBySitterAt: toDate(booking.agreement?.signedBySitterAt ?? null),
    cancellationReason: booking.cancellationReason ?? null,
    hasReview: booking.hasReview ?? false,
    createdAt: new Date(booking.createdAt),
    updatedAt: new Date(booking.updatedAt),
  }));

  await prisma.booking.createMany({ data: bookingRows });

  console.log(`Seeding ${seedPayments.length} payments…`);
  await prisma.payment.createMany({
    data: seedPayments.map((payment) => ({
      id: payment.id,
      bookingId: payment.bookingId,
      parentId: payment.parentId,
      parentName: payment.parentName,
      sitterId: payment.sitterId,
      sitterName: payment.sitterName,
      amount: payment.amount,
      platformFee: payment.platformFee,
      sitterEarnings: payment.sitterEarnings,
      commissionRate: payment.commissionRate,
      status: payment.status,
      method: payment.method,
      last4: payment.last4 ?? null,
      createdAt: new Date(payment.createdAt),
      paidAt: payment.status === "pending" ? null : new Date(payment.createdAt),
      refundedAt: toDate(payment.refundedAt ?? null),
    })),
  });

  console.log(`Seeding ${seedReviews.length} reviews…`);
  await prisma.review.createMany({
    data: seedReviews.map((review) => ({
      id: review.id,
      bookingId: review.bookingId,
      sitterId: review.sitterId,
      parentId: review.parentId,
      parentName: review.parentName,
      parentAvatarUrl: review.parentAvatarUrl ?? null,
      rating: review.rating,
      comment: review.comment,
      response: review.response ?? null,
      createdAt: new Date(review.createdAt),
    })),
  });

  console.log(`Seeding ${seedConversations.length} conversations…`);
  await prisma.conversation.createMany({
    data: seedConversations.map((conversation) => ({
      id: conversation.id,
      bookingId: conversation.bookingId,
      createdAt: new Date(conversation.lastMessageAt),
      updatedAt: new Date(conversation.lastMessageAt),
    })),
  });

  await prisma.conversationParticipant.createMany({
    data: seedConversations.flatMap((conversation) =>
      conversation.participantIds.map((userId) => ({
        conversationId: conversation.id,
        userId,
      })),
    ),
  });

  console.log(`Seeding ${seedMessages.length} messages…`);
  await prisma.message.createMany({
    data: seedMessages.map((message) => ({
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      body: message.body,
      read: message.read,
      createdAt: new Date(message.createdAt),
    })),
  });

  console.log(`Seeding ${seedPayouts.length} payouts…`);
  await prisma.payout.createMany({
    data: seedPayouts.map((payout) => ({
      id: payout.id,
      sitterId: payout.sitterId,
      amount: payout.amount,
      status: payout.status,
      periodStart: payout.periodStart,
      periodEnd: payout.periodEnd,
      createdAt: new Date(payout.createdAt),
      method: payout.method,
      last4: payout.last4 ?? "",
    })),
  });

  console.log(`Seeding ${seedNotifications.length} notifications…`);
  await prisma.notification.createMany({
    data: seedNotifications.map((notification) => ({
      id: notification.id,
      userId: notification.userId,
      title: notification.title,
      body: notification.body,
      type: notification.type,
      read: notification.read,
      createdAt: new Date(notification.createdAt),
      href: notification.href ?? null,
    })),
  });

  console.log("Demo data ready.");
  console.log(`Sign in with parent@example.com / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
