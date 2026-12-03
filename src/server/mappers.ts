import type {
  Availability as AvailabilityRecord,
  Booking as BookingRecord,
  Child as ChildRecord,
  Notification as NotificationRecord,
  ParentProfile as ParentProfileRecord,
  Payment as PaymentRecord,
  Payout as PayoutRecord,
  Review as ReviewRecord,
  SitterProfile as SitterProfileRecord,
  User as UserRecord,
} from "@prisma/client";
import type {
  Availability,
  Booking,
  Child,
  Notification,
  ParentProfile,
  Payment,
  Payout,
  Review,
  SessionUser,
  SitterProfile,
  User,
} from "@/types";

export function toNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toIso(value: Date | null | undefined): string | undefined {
  return value ? value.toISOString() : undefined;
}

export function toSessionUser(user: UserRecord): SessionUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    avatarUrl: user.avatarUrl ?? undefined,
  };
}

export function toUser(user: UserRecord): User {
  return {
    ...toSessionUser(user),
    phone: user.phone ?? undefined,
    location: user.location ?? undefined,
    status: user.status,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt.toISOString(),
    lastActiveAt: user.lastActiveAt.toISOString(),
  };
}

export function toParentProfile(profile: ParentProfileRecord): ParentProfile {
  return {
    id: profile.id,
    userId: profile.userId,
    address: profile.address,
    city: profile.city,
    state: profile.state,
    zip: profile.zip,
    emergencyContactName: profile.emergencyContactName,
    emergencyContactPhone: profile.emergencyContactPhone,
    bio: profile.bio ?? undefined,
  };
}

export function toChild(child: ChildRecord): Child {
  return {
    id: child.id,
    parentId: child.parentId,
    firstName: child.firstName,
    lastName: child.lastName,
    dateOfBirth: child.dateOfBirth,
    allergies: child.allergies,
    specialNeeds: child.specialNeeds ?? undefined,
    notes: child.notes ?? undefined,
    avatarColor: child.avatarColor,
  };
}

export function toSitterProfile(sitter: SitterProfileRecord): SitterProfile {
  return {
    id: sitter.id,
    userId: sitter.userId,
    displayName: sitter.displayName,
    headline: sitter.headline,
    bio: sitter.bio,
    city: sitter.city,
    state: sitter.state,
    hourlyRate: toNumber(sitter.hourlyRate),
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
    certifications: sitter.certifications.length > 0 ? sitter.certifications : undefined,
    dateOfBirth: sitter.dateOfBirth ?? undefined,
    photoUrl: sitter.photoUrl,
    coverGradient: sitter.coverGradient,
    joinedAt: sitter.joinedAt.toISOString(),
  };
}

export function toAvailability(slot: AvailabilityRecord): Availability {
  return {
    id: slot.id,
    sitterId: slot.sitterId,
    dayOfWeek: slot.dayOfWeek,
    startTime: slot.startTime,
    endTime: slot.endTime,
    isAvailable: slot.isAvailable,
  };
}

export function toBooking(booking: BookingRecord): Booking {
  const hasAgreement =
    Boolean(booking.signedByParentAt) ||
    Boolean(booking.signedBySitterAt) ||
    Boolean(booking.agreementParentName) ||
    Boolean(booking.agreementSitterName);

  return {
    id: booking.id,
    parentId: booking.parentId,
    parentName: booking.parentName,
    parentAvatarUrl: booking.parentAvatarUrl ?? undefined,
    sitterId: booking.sitterId,
    sitterUserId: booking.sitterUserId,
    sitterName: booking.sitterName,
    childIds: booking.childIds,
    childNames: booking.childNames,
    date: booking.date,
    startTime: booking.startTime,
    endTime: booking.endTime,
    hours: booking.hours,
    notes: booking.notes ?? undefined,
    status: booking.status,
    hourlyRate: toNumber(booking.hourlyRate),
    subtotal: toNumber(booking.subtotal),
    serviceFee: toNumber(booking.serviceFee),
    total: toNumber(booking.total),
    address: booking.address,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    paymentId: booking.paymentId ?? undefined,
    commissionCollectedAt: toIso(booking.commissionCollectedAt),
    agreement: hasAgreement
      ? {
          version: booking.agreementVersion,
          parentName: booking.agreementParentName ?? undefined,
          sitterName: booking.agreementSitterName ?? undefined,
          signedByParentAt: toIso(booking.signedByParentAt),
          signedBySitterAt: toIso(booking.signedBySitterAt),
        }
      : undefined,
    cancellationReason: booking.cancellationReason ?? undefined,
    hasReview: booking.hasReview,
  };
}

export function toPayment(payment: PaymentRecord): Payment {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    parentId: payment.parentId,
    parentName: payment.parentName,
    sitterId: payment.sitterId,
    sitterName: payment.sitterName,
    amount: toNumber(payment.amount),
    platformFee: toNumber(payment.platformFee),
    sitterEarnings: toNumber(payment.sitterEarnings),
    commissionRate: payment.commissionRate,
    status: payment.status,
    method: payment.method,
    last4: payment.last4 ?? undefined,
    createdAt: payment.createdAt.toISOString(),
    refundedAt: toIso(payment.refundedAt),
  };
}

export function toPayout(payout: PayoutRecord): Payout {
  return {
    id: payout.id,
    sitterId: payout.sitterId,
    amount: toNumber(payout.amount),
    status: payout.status,
    periodStart: payout.periodStart,
    periodEnd: payout.periodEnd,
    createdAt: payout.createdAt.toISOString(),
    method: "bank_transfer",
    last4: payout.last4,
  };
}

export function toReview(review: ReviewRecord): Review {
  return {
    id: review.id,
    bookingId: review.bookingId,
    sitterId: review.sitterId,
    parentId: review.parentId,
    parentName: review.parentName,
    parentAvatarUrl: review.parentAvatarUrl ?? undefined,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt.toISOString(),
    response: review.response ?? undefined,
  };
}

export function toNotification(notification: NotificationRecord): Notification {
  return {
    id: notification.id,
    userId: notification.userId,
    title: notification.title,
    body: notification.body,
    type: notification.type,
    read: notification.read,
    createdAt: notification.createdAt.toISOString(),
    href: notification.href ?? undefined,
  };
}
