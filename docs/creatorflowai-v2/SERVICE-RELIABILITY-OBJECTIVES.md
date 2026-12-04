# CreatorFlowAI V2 — Service Reliability Objectives (SLOs) & Alert Deduplication

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`PLATFORM_SLO_DEFINITIONS`, `createOpsAlertEngine`)

| SLO ID | Service Area | Target | Alert Threshold | Severity |
|---|---|---|---|---|
| `SLO-WEB-01` | Public Pages & SSR Routes (`/`, `/pricing`, `/review/*`) | 99.9% availability; TTFB <= 800ms | 2 consecutive 5xx synthetic probe failures | `critical` |
| `SLO-DB-01` | Auth & Wallet Reservation Integrity | 100% double-entry balance consistency (0 negative overdrafts) | Any ledger reconciliation mismatch > 0 credits | `critical` |
| `SLO-Q-01` | Fair Queue Dispatch Latency (Paid Tiers) | p95 queue wait <= 15s (non-backlog) | Oldest queued job >= 90s for 2 windows | `warning` |
| `SLO-FF-01` | FFmpeg Media Composition & FFprobe Integrity | >= 99.5% clean MP4/SRT output verification | Failure rate > 3% over 20 consecutive renders | `critical` |
| `SLO-PUB-01` | Scheduled Publishing Approval Compliance | 100% human approval verification before external publish | Any publish attempt missing approval token | `critical` |

## Alert Cooldown & Anti-Storm Rules (`createOpsAlertEngine`)
- Non-critical alerts share a default `300,000ms` (5-minute) cooldown keyed by `alertKey`, suppressing duplicate alert floods and incrementing `suppressedDuplicates`.
- Critical alerts throttle duplicates inside a `60,000ms` burst window while still recording every occurrence count.
