import { describe, expect, it } from "vitest";
import {
  canRevealContactDetails,
  getAgreementAccessState,
  isCommissionCollected,
} from "@/lib/booking-access";
import { makeBooking } from "@/test/factories";

describe("booking access gating", () => {
  it("keeps agreement and contact details locked until commission is collected", () => {
    const booking = makeBooking();

    expect(isCommissionCollected(booking)).toBe(false);
    expect(canRevealContactDetails(booking)).toBe(false);
    expect(getAgreementAccessState(booking, "parent")).toBe("locked");
    expect(getAgreementAccessState(booking, "sitter")).toBe("locked");
  });

  it("ignores signatures while commission is still missing", () => {
    const booking = makeBooking({
      agreement: {
        version: "2026-11",
        signedByParentAt: "2026-12-01T12:00:00.000Z",
        signedBySitterAt: "2026-12-01T12:05:00.000Z",
      },
    });

    expect(getAgreementAccessState(booking, "parent")).toBe("locked");
  });

  it("unlocks contact details once commission is collected", () => {
    const booking = makeBooking({ commissionCollectedAt: "2026-12-01T12:00:00.000Z" });

    expect(isCommissionCollected(booking)).toBe(true);
    expect(canRevealContactDetails(booking)).toBe(true);
  });

  it("shows the signing action to the party who has not signed yet", () => {
    const booking = makeBooking({
      commissionCollectedAt: "2026-12-01T12:00:00.000Z",
      agreement: {
        version: "2026-11",
        signedByParentAt: "2026-12-01T12:00:00.000Z",
      },
    });

    expect(getAgreementAccessState(booking, "parent")).toBe("awaiting-other");
    expect(getAgreementAccessState(booking, "sitter")).toBe("awaiting-you");
  });

  it("marks the agreement signed only when both parties have signed", () => {
    const booking = makeBooking({
      commissionCollectedAt: "2026-12-01T12:00:00.000Z",
      agreement: {
        version: "2026-11",
        signedByParentAt: "2026-12-01T12:00:00.000Z",
        signedBySitterAt: "2026-12-01T12:05:00.000Z",
      },
    });

    expect(getAgreementAccessState(booking, "parent")).toBe("signed");
    expect(getAgreementAccessState(booking, "sitter")).toBe("signed");
  });
});
