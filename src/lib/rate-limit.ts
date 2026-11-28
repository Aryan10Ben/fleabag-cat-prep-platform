import { createHash } from "node:crypto";

type RateLimitEntry = { count: number; resetAt: number };
export type RateLimitConfig = { id: string; limit: number; windowMs: number };
export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfterSeconds: number; unavailable?: boolean };

export function createMemoryLimiter(clock = Date.now, maxEntries = 10000) {
  const store = new Map<string, RateLimitEntry>();
  let calls = 0;
  return (key: string, config: RateLimitConfig): RateLimitResult => {
    const now = clock();
    const bucket = config.id + ":" + key;
    if (++calls % 256 === 0 || store.size >= maxEntries) {
      for (const [name, entry] of store) if (entry.resetAt <= now) store.delete(name);
    }
    const entry = store.get(bucket);
    if (!entry || now >= entry.resetAt) {
      if (!entry && store.size >= maxEntries) return {ok:false,retryAfterSeconds:Math.ceil(config.windowMs/1000)};
      store.set(bucket, { count: 1, resetAt: now + config.windowMs });
      return {ok:true};
    }
    if (entry.count >= config.limit) return {ok:false,retryAfterSeconds:Math.ceil((entry.resetAt-now)/1000)};
    entry.count++;
    return {ok:true};
  };
}

const local = createMemoryLimiter();
const atomicWindow = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('PTTL', KEYS[1])",
  "if ttl < 0 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); ttl = tonumber(ARGV[1]) end",
  "return {count, ttl}",
].join("\n");

type RedisSettings = {url:string; token:string; namespace:string};
export async function checkSharedLimit(key:string, config:RateLimitConfig, settings:RedisSettings, request:typeof fetch=fetch):Promise<RateLimitResult> {
  try {
    const url = new URL(settings.url);
    if (url.protocol!=="https:" || url.username || url.password || !settings.token || !settings.namespace) throw new Error("Invalid shared limiter settings");
    const hashed = createHash("sha256").update(key).digest("hex");
    const bucket = settings.namespace + ":" + config.id + ":" + hashed;
    const response = await request(url.toString(), {
      method:"POST",
      headers:{Authorization:"Bearer "+settings.token,"Content-Type":"application/json"},
      body:JSON.stringify(["EVAL",atomicWindow,"1",bucket,String(config.windowMs)]),
      cache:"no-store",signal:AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error("Shared limiter request failed");
    const body:unknown = await response.json();
    if (!body || typeof body!=="object" || !("result" in body) || !Array.isArray(body.result)) throw new Error("Invalid shared limiter response");
    const [count,ttl]=body.result;
    if (!Number.isSafeInteger(count) || count<1 || !Number.isSafeInteger(ttl) || ttl<0) throw new Error("Invalid shared limiter result");
    return count<=config.limit?{ok:true}:{ok:false,retryAfterSeconds:Math.max(1,Math.ceil(ttl/1000))};
  } catch {
    // Fail closed when explicitly configured; never expose remote credentials/errors.
    return {ok:false,retryAfterSeconds:3,unavailable:true};
  }
}
export async function checkRateLimit(key:string,config:RateLimitConfig):Promise<RateLimitResult> {
  const url=process.env.UPSTASH_REDIS_REST_URL;
  const token=process.env.UPSTASH_REDIS_REST_TOKEN;
  const namespace=process.env.CATPREP_RATE_LIMIT_NAMESPACE;
  if (!url && !token && !namespace) return local(key,config);
  if (!url || !token || !namespace) return {ok:false,retryAfterSeconds:3,unavailable:true};
  return checkSharedLimit(key,config,{url,token,namespace});
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}
export const RATE_LIMITS = {
  auth: { id: "auth", limit: 10, windowMs: 60_000 },
  submit: { id: "submit", limit: 20, windowMs: 60_000 },
} as const satisfies Record<string, RateLimitConfig>;
