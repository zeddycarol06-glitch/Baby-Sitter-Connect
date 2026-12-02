"use client";

import { AlertCircle, Loader2, Lock, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBookingContact } from "@/hooks/use-bookings";
import { canRevealContactDetails } from "@/lib/booking-access";
import { formatDate } from "@/lib/format";
import type { Booking } from "@/types";

export function BookingContactCard({
  booking,
  perspective,
}: {
  booking: Booking;
  perspective: "parent" | "sitter";
}) {
  const commissionCollected = canRevealContactDetails(booking);
  const contact = useBookingContact(booking.id, commissionCollected);
  const otherName = perspective === "parent" ? booking.sitterName : booking.parentName;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserRound className="size-4" aria-hidden="true" />
          Contact details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!commissionCollected ? (
          <div className="bg-muted/60 flex gap-3 rounded-xl p-4">
            <Lock className="text-muted-foreground mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Available after commission</p>
              <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                Email and phone numbers stay private until the platform fee and commission are
                collected for this booking. In-app messages remain available.
              </p>
            </div>
          </div>
        ) : contact.isPending ? (
          <p className="text-muted-foreground flex items-center gap-2 text-sm" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Unlocking contact details…
          </p>
        ) : contact.isError || !contact.data ? (
          <div className="border-destructive/20 bg-destructive/5 flex gap-3 rounded-xl border p-4">
            <AlertCircle className="text-destructive mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Couldn&apos;t unlock contact details</p>
              <p className="text-muted-foreground mt-1 text-xs">
                Please reopen this booking to try again.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2.5">
                <UserRound className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                <span className="font-medium">{contact.data.name || otherName}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${contact.data.email}`}
                  className="hover:text-primary break-all underline-offset-4 hover:underline"
                >
                  {contact.data.email}
                </a>
              </div>
              {contact.data.phone ? (
                <div className="flex items-center gap-2.5">
                  <Phone className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                  <a
                    href={`tel:${contact.data.phone}`}
                    className="hover:text-primary underline-offset-4 hover:underline"
                  >
                    {contact.data.phone}
                  </a>
                </div>
              ) : null}
            </div>
            <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              Unlocked {formatDate(booking.commissionCollectedAt ?? "", "MMM d")} after commission
              was collected.
            </p>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Keep in-app messages for care updates and requests — they stay on record if you need
              our support team.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
