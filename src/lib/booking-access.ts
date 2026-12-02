import type { Booking } from "@/types";

export type AgreementAccessState = "locked" | "awaiting-you" | "awaiting-other" | "signed";

export function isCommissionCollected(
  booking: Pick<Booking, "commissionCollectedAt">,
): boolean {
  return Boolean(booking.commissionCollectedAt);
}

export function canRevealContactDetails(
  booking: Pick<Booking, "commissionCollectedAt">,
): boolean {
  return isCommissionCollected(booking);
}

export function getAgreementAccessState(
  booking: Pick<Booking, "commissionCollectedAt" | "agreement">,
  perspective: "parent" | "sitter",
): AgreementAccessState {
  if (!isCommissionCollected(booking)) return "locked";

  const parentSigned = Boolean(booking.agreement?.signedByParentAt);
  const sitterSigned = Boolean(booking.agreement?.signedBySitterAt);

  if (parentSigned && sitterSigned) return "signed";

  const thisSideSigned = perspective === "parent" ? parentSigned : sitterSigned;
  return thisSideSigned ? "awaiting-other" : "awaiting-you";
}
