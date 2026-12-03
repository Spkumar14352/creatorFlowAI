# CreatorFlowAI V2 — Production Monitoring & Telemetry Plan (Stage 12B)

**Scope:** Vercel Serverless/SSR App, Supabase Postgres/Auth/Storage, External AI APIs, Razorpay Webhooks, and External Render Worker.

---

## 1. Core Telemetry Streams & Alert Thresholds

| Layer | Signal / Table / Endpoint | Target / Safe Range | Alert Trigger / Action |
|---|---|---|---|
| **Vercel Edge & SSR** | Function 5xx rate, `/pricing` & `/api/*` latency | `< 0.5%` 5xx; `/pricing` `< 800ms` | Alert immediately if HTTP `500` spikes or env error `env-error.ts:53` appears |
| **Supabase Auth** | Signup confirmation delivery, Google OAuth callback failures | `0` unconfigured redirect errors | Verify Supabase Redirect Allowlist & SMTP bounce logs |
| **Credit Ledger Integrity** | `reserve_credits` vs `finalize_credits` vs `refund_credits` | Zero negative spendable balances | Query mismatched stale reservations older than `15 min` |
| **Job Queue & Worker** | `generation_jobs` (`worker_lease_expires_at`, retry count) | Reclaim stale leases automatically | Alert if >3 consecutive FFmpeg render timeouts or worker `/health` down |
| **FinOps & Circuit Breaker** | `provider_spending_limits`, `usage_metering_records` | `<= $0.50/gen`, `<= $25/day`, `<= $250/mo` | Circuit breaker pauses automated runs automatically on breach |
| **Payments & Webhooks** | `/api/public/webhooks/razorpay` HMAC failure count | `0` valid-key HMAC failures | Alert on repeated HTTP `401/403` webhook rejections |
| **Scheduled Crons** | `agents-scheduler.ts`, `publish-scheduled.ts` | Authenticated `200 OK` | Alert if `x-cron-secret` returns `401` (`PUBLISH_CRON_SECRET` mismatch) |

## 2. Daily Pre-Beta & Post-Launch Check Routine

1. Inspect Screen 25 (`/admin`) FinOps cost variance & active breaker state.
2. Check Vercel Runtime Logs for unhandled Nitro exceptions.
3. Check Supabase Dashboard -> Database Health & Storage bucket utilization.
