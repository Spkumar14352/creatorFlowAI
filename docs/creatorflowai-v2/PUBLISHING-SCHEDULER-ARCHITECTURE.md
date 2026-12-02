# CreatorFlowAI V2 — Publishing Scheduler Architecture

**Engine:** `src/lib/production/flow-publish.ts` + `src/lib/production/content-series-engine.ts` (`convertLocalSlotToUtcIso`)  
**UI Surfaces:** `Publishing Studio` & `Publishing Calendar` tabs in `/approvals`, preserved legacy `/calendar`

## Scheduling Semantics
1. **Explicit Scheduling Modes:** Distinguishes `platform_native` (YouTube/Facebook), `creatorflow_managed` (Instagram/LinkedIn cron worker trigger), and `manual_reminder` (TikTok/X).
2. **Timezone Flexibility:** Supports `Asia/Kolkata` (IST, UTC+05:30) as a selectable option alongside `UTC` and global timezones, persisting canonical UTC timestamps (`scheduledAtUtcIso`) paired with local display labels.
3. **Approval Coupling:** Changing any scheduled date, visibility, account, or metadata automatically flips an already-approved draft back to `reapproval_required`.
