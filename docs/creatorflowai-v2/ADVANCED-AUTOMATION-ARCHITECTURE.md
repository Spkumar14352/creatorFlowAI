# CreatorFlowAI V2 — Advanced Automation Architecture (Phase 15)

- **Implementation:** [advanced-automation.ts](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/advanced-automation.ts), Screen 19 ([series.tsx](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/series.tsx)), `ProductionJobQueue` ([job-queue.ts](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/job-queue.ts)).
- **Three Production Modes:** `manual`, `assisted`, and `autopilot` — Autopilot requires `simulateWorkflowDryRun` summary and explicit authorization (`autopilotExplicitlyAuthorized: true`), and NEVER bypasses credit reservations, project budgets, or exact-hash publishing approval.
- **Emergency Shutdown (`createAutomationEmergencyController`):** Global pause, per-workflow pause, agent/provider/model disable, publishing pause, comment automation kill switch, and rule revocation.
- **Vercel Compatibility Constraint:** Browser closure does not lose durable job definitions once DB-backed; heavy FFmpeg renders in production still require off-serverless `RENDER_WORKER_URL` + cron scheduler (not localhost).
