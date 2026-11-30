type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 2000;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const candidate = forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
  return candidate.slice(0, 64);
}

/**
 * Browser calls from the voice page are same-origin.
 * Cross-site pages cannot use the public demo as an open proxy.
 * Headers can be spoofed by a custom client; pair this with rate limits.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === new URL(request.url).host;
    } catch {
      return false;
    }
  }

  return fetchSite === "same-origin" || fetchSite === "same-site" || fetchSite === "none";
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();

  if (buckets.size > MAX_BUCKETS) {
    buckets.forEach((bucket, bucketKey) => {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    });
  }

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (current.count >= limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
  }

  current.count += 1;
  return { ok: true };
}

export function retryAfterSeconds(
  result: { ok: true } | { ok: false; retryAfterSec: number }
): number {
  return result.ok ? 0 : result.retryAfterSec;
}

/** Strip credentials and upstream URLs before an error reaches the browser. */
export function redactSensitiveError(message: string): string {
  const redacted = message
    .replace(/sk-[a-zA-Z0-9_-]{4,}/g, "sk-[redacted]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/https?:\/\/\S+/gi, "[url]");

  if (/supabase|service_role|anon_key|webhook secret|picovoice/i.test(redacted)) {
    return "The voice service is unavailable right now. Please try again shortly.";
  }

  return redacted.slice(0, 280);
}
