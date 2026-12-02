# CreatorFlowAI V2 — Production Job Queue Architecture

**Implementation Modules:** `src/lib/production/job-queue.ts` + `src/lib/generation-jobs.functions.ts` (`public.generation_jobs`)

## 1. Canonical States & DB Compatibility Mapping

| Canonical Queue State | Mapped `public.generation_jobs.status` | Credit State | Notes |
|---|---|---|---|
| `draft` | `queued` (or unsubmitted draft) | `0` reserved | Screen 02 & Screen 04 draft creation charges `0` credits |
| `queued` | `queued` | `credits_reserved` locked | Deduplicated via `(user_id, idempotency_key)` |
| `running` | `processing` / `rendering` / `uploading` | Held in `credit_ledger` | Protected by `worker_lease_owner` + `worker_lease_expires_at` |
| `awaiting_approval` | `validating` | Held pending review | Pauses downstream publish/final export until human approval |
| `retrying` | `queued` (with exponential backoff) | Reservation preserved | Blocked automatically if `uncertain_completion = true` |
| `completed` | `completed` | Settled via `finalize_credits` | Output validated (`validateMediaAssetCandidate`) before settlement |
| `failed` | `failed` | Refunded (`refund_credits_by_ledger`) | Automatic refund on confirmed failure (`!uncertain_completion`) |
| `cancelled` | `cancelled` | Refunded (`refund_credits_by_ledger`) | User-initiated cancel releases lease and refunds credits |

## 2. Recovery & Concurrency Controls
- **Per-User Concurrency Protection:** `claimNextJob` enforces `maxConcurrentPerUser` and orders by `(priority DESC, createdAt ASC)`.
- **Stale Worker & Timeout Recovery:** `recoverStaleJobs` detects expired `leaseExpiresAt` or elapsed `timeoutMs` runs and safely transitions to `retrying` (or `failed` + refund once `maxRetries` is exhausted).
- **Uncertain Completion Safeguard:** When an external call times out after dispatch (`uncertainCompletion: true`), automatic retry is blocked so CreatorFlowAI never double-charges or spawns duplicate paid renders.
- **Honest Progress:** `progress` stays `null` (indeterminate state in UI) whenever real provider telemetry is unavailable.
