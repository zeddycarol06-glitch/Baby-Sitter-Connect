/**
 * Shared polling intervals for data that should feel live without a socket.
 */
export const NOTIFICATION_POLL_INTERVAL_MS = 10_000;
export const BOOKING_DETAIL_POLL_INTERVAL_MS = 15_000;
export const BOOKING_LIST_POLL_INTERVAL_MS = 20_000;

/**
 * Returns the interval only while the tab is visible. Returning `false` stops
 * TanStack Query's interval timer while the tab is hidden; the timer is
 * re-evaluated when the tab becomes visible again.
 */
export function visiblePollInterval(intervalMs: number): number | false {
  if (typeof document === "undefined") return intervalMs;
  return document.visibilityState === "visible" ? intervalMs : false;
}
