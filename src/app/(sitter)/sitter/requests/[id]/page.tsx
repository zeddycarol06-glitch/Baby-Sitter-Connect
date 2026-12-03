import { Suspense } from "react";
import { BookingDetailView } from "@/components/bookings/booking-detail-view";
import { PageSkeleton } from "@/components/shared/skeletons";

export default async function SitterRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BookingDetailView bookingId={id} perspective="sitter" />
    </Suspense>
  );
}
