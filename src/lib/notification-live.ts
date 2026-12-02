import type { Notification } from "@/types";

const BOOKING_HREF_PATTERN = /\/(?:bookings|requests)\/([^/?#]+)/;

/**
 * Pulls the booking id out of an in-app notification link. Both parent
 * (`/parent/bookings/:id`) and sitter (`/sitter/requests/:id`) links are
 * supported; anything else returns `null`.
 */
export function getBookingIdFromHref(href: string | undefined): string | null {
  if (!href) return null;

  const match = BOOKING_HREF_PATTERN.exec(href);
  const rawId = match?.[1];
  if (!rawId) return null;

  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
}

/**
 * Returns unread notifications the UI has not surfaced yet, newest first.
 * `seenIds` should contain every notification id already rendered, so a poll
 * that returns the same items never produces duplicate toasts or badges.
 */
export function getUnseenUnreadNotifications(
  notifications: Notification[],
  seenIds: ReadonlySet<string>,
): Notification[] {
  return notifications
    .filter((notification) => !notification.read && !seenIds.has(notification.id))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** Collects the unique booking ids referenced by a set of notifications. */
export function getNotificationBookingIds(notifications: Notification[]): string[] {
  const bookingIds = new Set<string>();

  for (const notification of notifications) {
    const bookingId = getBookingIdFromHref(notification.href);
    if (bookingId) bookingIds.add(bookingId);
  }

  return Array.from(bookingIds);
}
