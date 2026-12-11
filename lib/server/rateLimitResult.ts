/** Missing database counters must deny a request rather than bypass enforcement. */
export function distributedRateLimitResult(
  count: number | null | undefined,
  limit: number,
  windowEndMs: number,
  nowMs: number,
) {
  const validCount = typeof count === "number" && Number.isInteger(count) && count > 0;
  return {
    allowed: validCount && count <= limit,
    remaining: validCount ? Math.max(0, limit - count) : 0,
    retryAfterSeconds: Math.max(1, Math.ceil((windowEndMs - nowMs) / 1_000)),
  };
}
