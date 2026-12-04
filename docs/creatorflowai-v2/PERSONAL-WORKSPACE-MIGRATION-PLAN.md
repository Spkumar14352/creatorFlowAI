# CreatorFlowAI V2 — Personal Workspace Preservation & Migration Plan (Phase 17)

**Last Updated:** 2026-12-03  
**Migration Function (Draft Only):** `public.backfill_personal_workspaces_idempotent()` in [`20261202000800_phase17_teams_agencies_enterprise.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000800_phase17_teams_agencies_enterprise.sql)

## Guarantees
1. **Zero Auto-Migration of Production Accounts:** Draft SQL defines an idempotent helper `backfill_personal_workspaces_idempotent()` wrapped safely and NOT executed against production.
2. **No Merging of Balances or Projects:** Personal projects, Brand Kits, media, subscriptions, and credits stay inside `personal:<userId>`. Verified via `verifyPersonalWorkspacePreservation()` in Phase 17 Scenario A.
3. **Rollback:** `DROP FUNCTION IF EXISTS public.backfill_personal_workspaces_idempotent();` and unique index removal leaves existing personal profiles intact.
