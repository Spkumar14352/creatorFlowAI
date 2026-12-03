# CreatorFlowAI V2 — Incident Response Runbook (Stage 12B)

**Severity Classification:**
- **P1 (Critical):** Auth broken globally, secret exposure, double-charge/credit corruption, database outage, runaway API spend.
- **P2 (High):** Specific studio failure (e.g. Render Worker unreachable, `/pricing` load error, webhook delay).

---

## Playbook 1 — Runaway AI Spend or Provider Abuse (`P1`)
1. Open Screen 25 (`/admin`) -> engage **Emergency Spending Circuit Breaker** immediately.
2. Temporarily pause cron automations by rotating `PUBLISH_CRON_SECRET` in Vercel Env if scheduled jobs loop.
3. Audit `usage_metering_records` & `generation_jobs` for abusing `user_id` or prompt loop; revoke or quota-lock user via `admin-actions.functions.ts`.
4. Cap provider keys directly inside OpenRouter and `fal.ai` dashboards if needed.

## Playbook 2 — Bad Vercel Deployment (`P1/P2`)
1. Open Vercel Dashboard -> **Deployments** -> select prior healthy build -> click **Instant Rollback**.
2. Do NOT force-push or rewrite Git history (`AGENTS.md` Lovable sync protection).

## Playbook 3 — Suspected Secret Leak (`P1`)
1. Rotate exposed credential immediately at source (`SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `FAL_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PUBLISH_CRON_SECRET`).
2. Update Vercel Server Env vars and trigger clean redeploy.
3. Audit `admin_audit_logs` (immutable append-only table) and Supabase Auth sessions.

## Playbook 4 — Razorpay Webhook / Credit Sync Mismatch (`P1`)
1. Verify order ID in Razorpay Dashboard vs Supabase payment ledger table.
2. Confirm signature check (`RAZORPAY_WEBHOOK_SECRET`) wasn't stale after key rotation.
3. Replay single webhook cleanly (idempotency guard prevents double credit grant).

## Playbook 5 — External Render Worker Crash (`P2`)
1. Stale `worker_lease_expires_at` jobs auto-recover and trigger `refund_credits` cleanly for failed runs.
2. Restart Cloud Run / Fly.io container and check `/health` endpoint with Bearer `RENDER_WORKER_TOKEN`.
