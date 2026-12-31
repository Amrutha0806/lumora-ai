/** Short, instance-local circuit breaker. Durable provider quotas remain authoritative. */
export function providerWaitSeconds(
  status: 429 | 503,
  retryAfter: string | null,
  now = Date.now(),
) {
  const defaultSeconds = status === 429 ? 60 : 30;
  if (!retryAfter || !retryAfter.trim()) return defaultSeconds;
  const n = /^\d+$/.test(retryAfter.trim())
    ? Number(retryAfter)
    : (Date.parse(retryAfter) - now) / 1000;
  return Number.isFinite(n)
    ? Math.min(86_400, Math.max(defaultSeconds, Math.ceil(n)))
    : defaultSeconds;
}
