# CreatorFlowAI V2 — Dry-Run Horizontal Worker Scaling Strategy

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`evaluateWorkerScalingStrategy`)

## 1. Strict Zero-Spend Dry-Run Enforcement
Phase 18 implements the scaling decision engine in **strict dry-run advisory mode**:
- `activatesPaidProvisioning: false`
- `autoProvisioned: false`

## 2. Scaling Decision Signals & Guardrails
`evaluateWorkerScalingStrategy` evaluates queue depth, oldest queued job age, arrival rate vs per-worker completion rate, average CPU/RAM utilization, provider quota headroom, cooldown timers, and monthly worker budget ceilings:
1. **`blocked_by_cooldown`:** Prevents scale-up/down flapping while `cooldownRemainingSec > 0`.
2. **`throttle_due_to_provider_limit`:** Refuses to scale out worker pools when upstream `providerRateLimitHeadroomPct <= 10%` (avoiding paid compute waiting on 429s).
3. **`blocked_by_budget_ceiling`:** Enforces `monthlyWorkerBudgetCeilingUsd` before recommending extra replicas.
4. **`scale_up_recommended` / `scale_down_recommended` / `hold_steady`:** Deterministic recommendations displayed inside Screen 25 (`AdminInfrastructureControlCenter`) for operator review.
