import type { Booking } from "@/types";

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  const timestamp = "2026-12-01T12:00:00.000Z";

  return {
    id: "bk_test",
    parentId: "usr_parent",
    parentName: "Alex Morgan",
    sitterId: "sit_maya",
    sitterUserId: "usr_sitter",
    sitterName: "Maya Thompson",
    childIds: ["child_1"],
    childNames: ["Ava Morgan"],
    date: "2026-12-10",
    startTime: "18:00",
    endTime: "22:00",
    hours: 4,
    status: "pending",
    hourlyRate: 22,
    subtotal: 88,
    serviceFee: 7.04,
    total: 95.04,
    address: "1420 Queen Anne Ave N, Seattle, WA 98109",
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}
