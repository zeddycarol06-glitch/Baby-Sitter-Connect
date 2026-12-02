import { describe, expect, it } from "vitest";
import {
  getBookingIdFromHref,
  getNotificationBookingIds,
  getUnseenUnreadNotifications,
} from "@/lib/notification-live";
import { makeNotification } from "@/test/factories";

describe("notification live helpers", () => {
  it("extracts booking ids from parent and sitter links", () => {
    expect(getBookingIdFromHref("/parent/bookings/bk_parent_1")).toBe("bk_parent_1");
    expect(getBookingIdFromHref("/sitter/requests/bk_sitter_2")).toBe("bk_sitter_2");
    expect(getBookingIdFromHref("/sitter/requests/bk_sitter_2?tab=agreement")).toBe("bk_sitter_2");
    expect(getBookingIdFromHref("/parent/bookings/bk_parent_1#agreement")).toBe("bk_parent_1");
  });

  it("ignores links that are not tied to a booking", () => {
    expect(getBookingIdFromHref(undefined)).toBeNull();
    expect(getBookingIdFromHref("")).toBeNull();
    expect(getBookingIdFromHref("/parent/payments")).toBeNull();
    expect(getBookingIdFromHref("/parent/messages?bookingId=bk_1")).toBeNull();
  });

  it("deduplicates booking ids across notifications", () => {
    expect(
      getNotificationBookingIds([
        makeNotification({ id: "ntf_1", href: "/parent/bookings/bk_1" }),
        makeNotification({ id: "ntf_2", href: "/sitter/requests/bk_1" }),
        makeNotification({ id: "ntf_3", href: "/parent/bookings/bk_2" }),
        makeNotification({ id: "ntf_4" }),
      ]),
    ).toEqual(["bk_1", "bk_2"]);
  });

  it("returns only unread, unseen notifications, newest first", () => {
    const seenIds = new Set(["ntf_seen"]);
    const notifications = [
      makeNotification({
        id: "ntf_read",
        read: true,
        createdAt: "2026-12-01T13:00:00.000Z",
      }),
      makeNotification({ id: "ntf_seen", createdAt: "2026-12-01T12:30:00.000Z" }),
      makeNotification({ id: "ntf_older", createdAt: "2026-12-01T10:00:00.000Z" }),
      makeNotification({ id: "ntf_newest", createdAt: "2026-12-01T14:00:00.000Z" }),
    ];

    expect(getUnseenUnreadNotifications(notifications, seenIds).map((item) => item.id)).toEqual([
      "ntf_newest",
      "ntf_older",
    ]);
  });
});
