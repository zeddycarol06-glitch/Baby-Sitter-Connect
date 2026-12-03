"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  confirmBooking,
  confirmBookingCheckout,
  createBooking,
  createBookingCheckout,
  getBooking,
  getBookingContact,
  getBookings,
  getParentPayments,
  payForBooking,
  refundPayment,
  signBookingAgreement,
  updateBookingStatus,
  type BookingListParams,
} from "@/lib/api/bookings";
import {
  BOOKING_DETAIL_POLL_INTERVAL_MS,
  BOOKING_LIST_POLL_INTERVAL_MS,
  visiblePollInterval,
} from "@/lib/polling";
import type { BookingStatus, CreateBookingPayload, CreatePaymentPayload } from "@/types";

export function useBookings(params?: BookingListParams) {
  return useQuery({
    queryKey: ["bookings", params],
    queryFn: () => getBookings(params),
    placeholderData: keepPreviousData,
    refetchInterval: () => visiblePollInterval(BOOKING_LIST_POLL_INTERVAL_MS),
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: ["booking", id],
    queryFn: () => getBooking(id),
    enabled: Boolean(id),
    refetchInterval: () => visiblePollInterval(BOOKING_DETAIL_POLL_INTERVAL_MS),
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: BookingStatus; reason?: string }) =>
      updateBookingStatus(id, status, reason),
    onSuccess: (booking) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking", booking.id] });
      queryClient.invalidateQueries({ queryKey: ["parent-summary"] });
      queryClient.invalidateQueries({ queryKey: ["sitter-summary"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });
}

export function usePayBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePaymentPayload) => payForBooking(payload),
    onSuccess: ({ booking }) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking", booking.id] });
      queryClient.invalidateQueries({ queryKey: ["parent-summary"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useConfirmBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => confirmBooking(id),
    onSuccess: (booking) => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking", booking.id] });
      queryClient.invalidateQueries({ queryKey: ["parent-summary"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useSignBookingAgreement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, signerName }: { id: string; signerName: string }) =>
      signBookingAgreement(id, signerName),
    onSuccess: (booking) => {
      queryClient.setQueryData(["booking", booking.id], booking);
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useBookingContact(bookingId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["booking-contact", bookingId],
    queryFn: () => getBookingContact(bookingId),
    enabled,
    retry: false,
  });
}

export function useCreateBookingRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateBookingPayload) => createBooking(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["parent-summary"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useParentPayments() {
  return useQuery({ queryKey: ["payments"], queryFn: getParentPayments });
}

export function useCreateBookingCheckout() {
  return useMutation({
    mutationFn: (bookingId: string) => createBookingCheckout(bookingId),
  });
}

export function useConfirmBookingCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => confirmBookingCheckout(sessionId),
    onSuccess: ({ booking }) => {
      queryClient.setQueryData(["booking", booking.id], booking);
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["parent-summary"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useRefundPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => refundPayment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-payments"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });
}
