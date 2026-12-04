# CreatorFlowAI V2 — Scalable System Architecture & 7-Stage Roadmap

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`INFRA_SCALING_ROADMAP_7_STAGES`)  
**Admin UI:** [`AdminInfrastructureControlCenter.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/admin/AdminInfrastructureControlCenter.tsx) (mounted inside Screen 25 [`admin.index.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/admin.index.tsx))

## 1. Hybrid Cost-Protected Architecture Topology

1. **Tier 1 — Vercel Serverless Web/API Plane:** Serves public marketing pages (`/`, `/pricing`, `/features`, `/how-it-works`, `/blog`, `/help`, `/review/$token`), authenticated app routes, ledger checks, and lightweight AI gateway dispatch.
2. **Tier 2 — Supabase Data, Multi-Tenant RLS & Wallet Plane:** Owns auth, 12-role multi-tenant RBAC, credit wallets (`personal:<uid>`, `org:<orgId>`), idempotency keys, project versions, and worker lease state (`000100..000900` draft migrations).
3. **Tier 3 — Fair Multi-Tenant Scheduler (`createFairMultiTenantScheduler`):** Prevents heavy agencies from starving solo creators using per-tenant concurrency caps, provider concurrency caps, priority + age boosting, and global backpressure.
4. **Tier 4 — Asynchronous CPU & Deferred GPU Worker Pools:** Isolated nodes authenticating via short-lived scoped tokens (`verifyWorkerScopeToken`) pulling leased jobs without raw admin or wallet mutation scopes.

## 2. Seven-Stage Progressive Scaling Roadmap (Stages 3–7 Deferred)

| Stage | Name | Trigger Threshold | Activation Status |
|---|---|---|---|
| 1 | Zero-Spend Stabilized Baseline | Launch (`0–100` users) | **Active locally** |
| 2 | Dedicated CPU Render Worker Node | Queue wait p95 > 20s OR >= 50 active paying creators | **Awaiting owner deployment** (`RENDER_WORKER_URL`) |
| 3 | Read-Indexed & Pooled Postgres Scaling | >= 500 creators / >1M ledger rows | **Deferred until traffic threshold** |
| 4 | Cloudflare R2 + Byte-Range Media CDN | Monthly egress > 500 GB | **Deferred until traffic threshold** |
| 5 | Horizontally Scaled CPU Worker Pool | >= 1,500 active users / agency bursts | **Deferred until traffic threshold** |
| 6 | Selective Self-Hosted GPU Inference Cluster | API COGS > GPU break-even (>= 3,000 subs) | **Deferred until traffic threshold** |
| 7 | Multi-Region HA Enterprise Deployment | 10,000+ users & enterprise SLAs | **Deferred until traffic threshold** |
