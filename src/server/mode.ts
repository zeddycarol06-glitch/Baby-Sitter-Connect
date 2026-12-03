/**
 * Server-side view of the mock-mode flag. The public variable is inlined into
 * client bundles, but it is also visible to route handlers at runtime.
 */
export function mocksEnabled(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCKS !== "false";
}
