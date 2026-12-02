import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BookingContactCard } from "@/components/bookings/booking-contact-card";
import { makeBooking } from "@/test/factories";

type ContactState = {
  isPending: boolean;
  isError: boolean;
  data:
    | {
        name: string;
        email: string;
        phone?: string;
      }
    | undefined;
};

const { contactState } = vi.hoisted(() => ({
  contactState: {
    current: {
      isPending: false,
      isError: false,
      data: undefined,
    } as ContactState,
  },
}));

vi.mock("@/hooks/use-bookings", () => ({
  useBookingContact: () => contactState.current,
}));

describe("BookingContactCard", () => {
  beforeEach(() => {
    contactState.current = { isPending: false, isError: false, data: undefined };
  });

  it("hides contact details until commission is collected", () => {
    render(<BookingContactCard booking={makeBooking()} perspective="parent" />);

    expect(screen.getByText(/Available after commission/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /maya@example.com/i })).not.toBeInTheDocument();
  });

  it("shows a loading state while contact details unlock", () => {
    contactState.current = { isPending: true, isError: false, data: undefined };

    render(
      <BookingContactCard
        booking={makeBooking({ commissionCollectedAt: "2026-12-01T12:00:00.000Z" })}
        perspective="parent"
      />,
    );

    expect(screen.getByText(/Unlocking contact details/i)).toBeInTheDocument();
  });

  it("shows a retryable error state when contact details fail to load", () => {
    contactState.current = { isPending: false, isError: true, data: undefined };

    render(
      <BookingContactCard
        booking={makeBooking({ commissionCollectedAt: "2026-12-01T12:00:00.000Z" })}
        perspective="parent"
      />,
    );

    expect(screen.getByText(/Couldn't unlock contact details/i)).toBeInTheDocument();
  });

  it("reveals email and phone once commission is collected", () => {
    contactState.current = {
      isPending: false,
      isError: false,
      data: {
        name: "Maya Thompson",
        email: "maya@example.com",
        phone: "(206) 555-0120",
      },
    };

    render(
      <BookingContactCard
        booking={makeBooking({ commissionCollectedAt: "2026-12-01T12:00:00.000Z" })}
        perspective="parent"
      />,
    );

    expect(screen.getByRole("link", { name: "maya@example.com" })).toHaveAttribute(
      "href",
      "mailto:maya@example.com",
    );
    expect(screen.getByRole("link", { name: "(206) 555-0120" })).toHaveAttribute(
      "href",
      "tel:(206) 555-0120",
    );
  });
});
