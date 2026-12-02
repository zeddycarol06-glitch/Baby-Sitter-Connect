import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BookingAgreementCard } from "@/components/bookings/booking-agreement-card";
import { makeBooking } from "@/test/factories";

const { signAgreement } = vi.hoisted(() => ({ signAgreement: vi.fn() }));

vi.mock("@/hooks/use-bookings", () => ({
  useSignBookingAgreement: () => ({ mutate: signAgreement, isPending: false }),
}));

describe("BookingAgreementCard", () => {
  beforeEach(() => {
    signAgreement.mockReset();
  });

  it("explains why the agreement is locked before commission is collected", () => {
    render(<BookingAgreementCard booking={makeBooking()} perspective="parent" />);

    expect(screen.getByText(/Locked until commission is collected/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Review & sign/i })).not.toBeInTheDocument();
  });

  it("offers signing once commission is collected and this party has not signed", () => {
    render(
      <BookingAgreementCard
        booking={makeBooking({ commissionCollectedAt: "2026-12-01T12:00:00.000Z" })}
        perspective="parent"
      />,
    );

    expect(screen.getByRole("button", { name: /Review & sign/i })).toBeInTheDocument();
  });

  it("waits for the other party after this party signs", () => {
    render(
      <BookingAgreementCard
        booking={makeBooking({
          commissionCollectedAt: "2026-12-01T12:00:00.000Z",
          agreement: {
            version: "2026-11",
            signedByParentAt: "2026-12-01T12:00:00.000Z",
          },
        })}
        perspective="parent"
      />,
    );

    expect(screen.getByText(/Your signature is on file/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Review & sign/i })).not.toBeInTheDocument();
  });

  it("confirms when both signatures are on file", () => {
    render(
      <BookingAgreementCard
        booking={makeBooking({
          commissionCollectedAt: "2026-12-01T12:00:00.000Z",
          agreement: {
            version: "2026-11",
            signedByParentAt: "2026-12-01T12:00:00.000Z",
            signedBySitterAt: "2026-12-01T12:05:00.000Z",
          },
        })}
        perspective="sitter"
      />,
    );

    expect(screen.getByText(/Both signatures are on file/i)).toBeInTheDocument();
  });
});
