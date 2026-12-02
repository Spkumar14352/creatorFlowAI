# CreatorFlowAI V2 — Content Series & Scheduling Automation Architecture (Screen 19)

**Status:** Implemented & Unit/E2E Verified (`Scenario B` & `Scenario E`)  
**Route:** `src/routes/_authenticated/series.tsx` (unflagged from `soon: true` in sidebar)  
**Engine:** `src/lib/production/content-series-engine.ts` + `supabase/migrations/20261202000200_phase07_vault_series_automation.sql` (`content_series`, `series_episodes`)

## Key Capabilities & Limits
1. **Timezone-Aware Scheduling (`Asia/Kolkata` Default):** `convertLocalSlotToUtcIso` maps recurring series cadences (`daily`, `every_2_days`, `weekly`, `custom_days`) cleanly from wall-clock local slots (default `Asia/Kolkata`, UTC+05:30) to canonical UTC timestamps.
2. **Hard Budget Ceilings & Auto-Pause:** Enforces `maxCreditsPerEpisode`, `maxDailyCredits`, `maxMonthlyCredits`, and `maxSeriesBudget`. Exceeding any threshold immediately rejects further spend and sets `series.status = "paused_budget"`.
3. **Manual, Assisted & Autopilot Modes:** Even in `autopilot` mode, `requireHumanApproval: true` strictly blocks `scheduled` / `published` transitions unless the exact artifact hash holds an active human approval.
4. **Pause / Resume Controls:** Users can pause or resume any series directly from Screen 19 without losing queue ordering.
