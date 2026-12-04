# CreatorFlowAI V2 — Fair Multi-Tenant Intelligent Job Scheduler

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`createFairMultiTenantScheduler`)

## 1. Fairness & Anti-Monopolization Algorithm
When multiple agencies and individual creators queue work concurrently:
1. **Per-Tenant Active Concurrency Cap:** Blocks any single `org:<orgId>` or `user:<uid>` from consuming all workers simultaneously (verified in `tests/phase18/phase18-platform-scale.test.ts` Test `Phase 18.2`: 10 agency jobs vs 1 creator job cannot starve the solo creator).
2. **Per-Provider Concurrency Cap:** Protects upstream external API gateways (`openrouter`, `fal`, `elevenlabs`, `ffmpeg_cpu`) from burst 429 failures.
3. **Wait-Age Boost + Recent Dispatch Penalty:** Ensures queued lower-tier or non-burst creators rise in effective priority (`priority + waitMs / agingIntervalMs + tierWeight - activePenalty`).
4. **Global & Tenant Backpressure:** Returns `BACKPRESSURE_QUEUE_FULL` (`maxGlobalQueueDepth`) or `TENANT_QUEUE_CAP` cleanly without silent retries or dropped ledger checks.
5. **Idempotency & Safe Reclaim:** Deduplicates `${tenantKey}:${idempotencyKey}` and moves jobs exceeding `maxRetries` on expired leases cleanly to `dead_letter` with `settledCredits = 0`.
