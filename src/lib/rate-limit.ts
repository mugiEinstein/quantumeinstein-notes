type RateLimitOptions = {
  windowMs: number;
  max: number;
};

type RateLimitResult = {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const STORE_KEY = "__qe_rate_limit_store__";

function getStore() {
  const globalObject = globalThis as typeof globalThis & {
    [STORE_KEY]?: Map<string, Bucket>;
  };

  if (!globalObject[STORE_KEY]) {
    globalObject[STORE_KEY] = new Map<string, Bucket>();
  }

  return globalObject[STORE_KEY];
}

export function getClientIp(request: Request) {
  const xForwardedFor = request.headers.get("x-forwarded-for") ?? "";
  const first = xForwardedFor.split(",")[0]?.trim();

  if (first) {
    return first;
  }

  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function checkRateLimit(request: Request, scope: string, options: RateLimitOptions): RateLimitResult {
  const store = getStore();
  const now = Date.now();
  const ip = getClientIp(request);
  const key = `${scope}:${ip}`;

  const current = store.get(key);
  if (!current || current.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + options.windowMs });
    return {
      allowed: true,
      retryAfterSec: Math.ceil(options.windowMs / 1000),
      remaining: Math.max(options.max - 1, 0),
    };
  }

  if (current.count >= options.max) {
    return {
      allowed: false,
      retryAfterSec: Math.max(Math.ceil((current.resetAt - now) / 1000), 1),
      remaining: 0,
    };
  }

  current.count += 1;
  store.set(key, current);

  return {
    allowed: true,
    retryAfterSec: Math.max(Math.ceil((current.resetAt - now) / 1000), 1),
    remaining: Math.max(options.max - current.count, 0),
  };
}
