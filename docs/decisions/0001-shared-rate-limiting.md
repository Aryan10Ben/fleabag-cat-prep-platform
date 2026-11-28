# Optional shared rate limiting

The original in-memory Map cannot coordinate across Vercel instances. This branch introduces an optional Upstash-compatible HTTPS REST adapter using one atomic Redis Lua operation (INCR and expiry), hashed identifiers and bounded timeout. See https://upstash.com/docs/redis/features/restapi and https://upstash.com/docs/redis/sdks/ratelimit-ts/algorithms.

No new infrastructure is provisioned. All three server-only variables are required to enable it: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, CATPREP_RATE_LIMIT_NAMESPACE. Use distinct preview and production namespaces/databases. Unconfigured mode keeps the bounded process-local fallback; partial configuration or remote failure fails closed with a retryable error. No client-visible token or remote error details. Mock/PYQ submissions return HTTP 429 or 503 with Retry-After; login has a generic temporary-unavailability message.

Current coverage: login by normalized email and submit by existing IP/user composite key. Admin-specific throttling, trusted proxy IP policy, account-wide submit limiting, and actual remote load testing remain pending. CI tests simulated responses; deployment requires review and a real isolated Redis integration test. Rollback: remove all three variables to restore local mode or revert branch. Do not configure production without explicit approval.
