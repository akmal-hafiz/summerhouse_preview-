import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isIP } from "node:net";
import { logServerError, logServerWarning } from "./logger";

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

function trustedClientIpHeader(): string | null {
  const header = process.env.TRUSTED_CLIENT_IP_HEADER;
  return header && /^[a-z0-9-]+$/i.test(header) ? header : null;
}

let warnedNoTrustedClientIp = false;
/** Once per process: the pilot is on but no valid trusted IP header is set, so per-IP limits fall back to "shared". */
export function warnIfNoTrustedClientIp(): void {
  if (warnedNoTrustedClientIp || process.env.CUSTOMER_PILOT_ENABLED !== "1" || trustedClientIpHeader()) return;
  warnedNoTrustedClientIp = true;
  const message = "TRUSTED_CLIENT_IP_HEADER is not set to a valid header name; per-IP rate limits are off for password reset.";
  if (process.env.NODE_ENV === "production") logServerError("[security:trusted-client-ip]", new Error(message));
  else logServerWarning("[security:trusted-client-ip]", { message });
}

export function getTrustedClientIp(request: NextRequest): string | null {
  // Only enable when ingress strips and overwrites this header and origin is private.
  const header = trustedClientIpHeader();
  if (!header) return null;
  const value = request.headers.get(header)?.trim();
  if (!value || value.length > 64 || !isIP(value)) return null;
  return value;
}

export function rateLimitRequest(
  request: NextRequest,
  {
    key,
    limit = 60,
    windowMs = 60_000,
  }: {
    key: string;
    limit?: number;
    windowMs?: number;
  }
) {
  const now = Date.now();
  if (buckets.size >= MAX_BUCKETS) {
    for (const [id, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(id);
    }
  }
  const bucketKey = `${key}:${getTrustedClientIp(request) || "shared"}`;
  const current = buckets.get(bucketKey);

  if (!current || current.resetAt <= now) {
    if (!current && buckets.size >= MAX_BUCKETS) {
      return NextResponse.json({ success: false, error: "Please try again shortly." }, {
        status: 429, headers: { "Retry-After": "60" },
      });
    }
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return null;
  }

  current.count += 1;
  if (current.count <= limit) return null;

  return NextResponse.json(
    { success: false, error: "Too many requests. Please wait a moment and try again." },
    {
      status: 429,
      headers: {
        "Retry-After": String(Math.ceil((current.resetAt - now) / 1000)),
      },
    }
  );
}
