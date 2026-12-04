# CreatorFlowAI V2 — Disaster Recovery & Emergency Incident Runbook

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`HA_FAILURE_RECOVERY_MATRIX`, `createEmergencyOperationsController`)

## 1. Failure Response Playbook

| Scenario ID | Failure Condition | Immediate Automated Protection | Operator Action | Wallet & Data Safety Guarantee |
|---|---|---|---|---|
| `HA-01` | Worker node crashes mid-render | `reclaimOfflineWorkers` + `reclaimExpiredLeases` requeues job up to `maxRetries` | Inspect Screen 25 worker logs; drain faulty worker | Idempotency key blocks double-charge; dead-letter releases reservation |
| `HA-02` | AI provider returns `401` / `404` / `429` / `5xx` | Circuit breaker isolates provider (`fal` open on `401`, `openrouter` guarded on `404`) | Rotate key or update verified model alias | Zero silent paid escalation; user edits/local renders keep working |
| `HA-03` | Single agency bursts 200+ renders | Fair scheduler enforces per-tenant concurrency & queue caps | Monitor Screen 25 queue depth | Solo creators retain dispatch fairness; 9-layer budgets enforced |
| `HA-04` | Cost spike or payment anomaly | Activate `pauseNewChargeableGenerations` or `pauseExternalPublishing` with mandatory audit reason | Verify billing webhook HMAC logs before resuming | In-flight settlements & refunds finish cleanly; zero balance mutations |

## 2. Database Backup & Recovery Procedure
1. Always take an isolated `pg_dump` backup inside Supabase before applying ANY pending migration (`20261202000100..000900`).
2. Test every migration in an isolated staging Supabase project first.
3. For `000900` rollback instructions, run the commented rollback SQL block at the bottom of [`20261202000900_phase18_scaling_indexes_workers.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000900_phase18_scaling_indexes_workers.sql).
