"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Clock3,
  FileSignature,
  Loader2,
  Lock,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSignBookingAgreement } from "@/hooks/use-bookings";
import { getErrorMessage } from "@/lib/api/client";
import { getAgreementAccessState } from "@/lib/booking-access";
import { formatDate } from "@/lib/format";
import { agreementSignatureSchema, type AgreementSignatureValues } from "@/schemas/booking";
import type { Booking } from "@/types";

const CONFIDENTIALITY_TERMS = [
  "I will keep private all information shared about the family, including children's names, ages, routines, health details, home address, photographs, and schedules.",
  "I will use this information only to provide the care described in this booking, and will not share it with anyone else except with the parent's permission or where required by law.",
  "I will not post photos, videos, or stories about the family or children on social media or messaging apps.",
  "I understand these obligations continue for two years after the booking ends, and that I should report any safety concern through the app rather than sharing it publicly.",
] as const;

function SignatureRow({
  name,
  signedAt,
  label,
}: {
  name: string;
  signedAt?: string;
  label: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-muted-foreground text-xs">{label}</p>
      </div>
      {signedAt ? (
        <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          Signed {formatDate(signedAt, "MMM d")}
        </span>
      ) : (
        <span className="text-muted-foreground flex shrink-0 items-center gap-1 text-xs">
          <Clock3 className="size-3.5" aria-hidden="true" />
          Pending
        </span>
      )}
    </div>
  );
}

export function BookingAgreementCard({
  booking,
  perspective,
}: {
  booking: Booking;
  perspective: "parent" | "sitter";
}) {
  const [open, setOpen] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const signAgreement = useSignBookingAgreement();

  const isParent = perspective === "parent";
  const agreementState = getAgreementAccessState(booking, perspective);
  const commissionCollected = agreementState !== "locked";
  const parentSignedAt = booking.agreement?.signedByParentAt;
  const sitterSignedAt = booking.agreement?.signedBySitterAt;
  const thisSideSigned = agreementState === "awaiting-other" || agreementState === "signed";
  const otherParty = isParent ? booking.sitterName.split(" ")[0] : booking.parentName.split(" ")[0];
  const bothSigned = agreementState === "signed";

  const form = useForm<AgreementSignatureValues>({
    resolver: zodResolver(agreementSignatureSchema),
    defaultValues: {
      signerName: isParent ? booking.parentName : booking.sitterName,
      acceptConfidentiality: false,
    },
  });

  function onSubmit(values: AgreementSignatureValues) {
    setFormError(null);
    signAgreement.mutate(
      { id: booking.id, signerName: values.signerName },
      {
        onSuccess: () => {
          toast.success("Confidentiality agreement signed");
          setAccepted(false);
          setOpen(false);
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSignature className="size-4" aria-hidden="true" />
          Confidentiality agreement
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!commissionCollected ? (
          <div className="bg-muted/60 flex gap-3 rounded-xl p-4">
            <Lock className="text-muted-foreground mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Locked until commission is collected</p>
              <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
                The app must collect its fee and commission before either party can sign. This
                booking predates that step, so no agreement is available yet.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1">
              <SignatureRow
                name={booking.parentName}
                signedAt={parentSignedAt}
                label="Parent"
              />
              <SignatureRow
                name={booking.sitterName}
                signedAt={sitterSignedAt}
                label="Babysitter"
              />
            </div>

            {bothSigned ? (
              <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                <ShieldCheck className="size-4" aria-hidden="true" />
                Both signatures are on file. Version {booking.agreement?.version ?? "2026-11"}.
              </p>
            ) : thisSideSigned ? (
              <p className="text-muted-foreground text-xs">
                Your signature is on file. Waiting for {otherParty} to sign.
              </p>
            ) : (
              <Button onClick={() => setOpen(true)} className="w-full sm:w-auto">
                <PenLine className="size-4" aria-hidden="true" />
                Review &amp; sign
              </Button>
            )}
          </>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Confidentiality agreement</DialogTitle>
            <DialogDescription>
              Booking {booking.id} · {isParent ? booking.sitterName : booking.parentName}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="bg-muted/60 max-h-52 space-y-3 overflow-y-auto rounded-xl p-4 text-xs leading-relaxed">
              <p className="font-semibold">Keeping your family private</p>
              {CONFIDENTIALITY_TERMS.map((term) => (
                <p key={term}>• {term}</p>
              ))}
            </div>

            {formError ? (
              <p role="alert" className="text-destructive text-sm">
                {formError}
              </p>
            ) : null}

            <FormField
              label="Type your full name to sign"
              htmlFor="agreement-signer"
              error={form.formState.errors.signerName?.message}
              hint="Your typed name counts as your electronic signature."
              required
            >
              <Input
                id="agreement-signer"
                autoComplete="name"
                className="h-11 rounded-xl"
                aria-invalid={Boolean(form.formState.errors.signerName)}
                {...form.register("signerName")}
              />
            </FormField>

            <div className="space-y-2">
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="agreement-accept"
                  checked={accepted}
                  onCheckedChange={(checked) => {
                    setAccepted(checked === true);
                    form.setValue("acceptConfidentiality", checked === true, {
                      shouldValidate: true,
                    });
                  }}
                  aria-invalid={Boolean(form.formState.errors.acceptConfidentiality)}
                />
                <Label htmlFor="agreement-accept" className="text-xs leading-relaxed font-normal">
                  I have read and accept the confidentiality terms above, and agree that my typed
                  name is my electronic signature.
                </Label>
              </div>
              {form.formState.errors.acceptConfidentiality?.message ? (
                <p role="alert" className="text-destructive text-xs font-medium">
                  {form.formState.errors.acceptConfidentiality.message}
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-brand-terracotta text-white hover:bg-brand-terracotta-dark"
                disabled={signAgreement.isPending}
              >
                {signAgreement.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Sign agreement
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
