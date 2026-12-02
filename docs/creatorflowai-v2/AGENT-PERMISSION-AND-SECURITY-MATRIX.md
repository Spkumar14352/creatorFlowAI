# CreatorFlowAI V2 — Agent Permission & Phase 07 Security Matrix

**Status:** Enforced & Unit Tested  

## Least-Privilege Permission Controls (`FORBIDDEN_AGENT_PRIVILEGES`)
AI agents in `AGENT_REGISTRY_25` are strictly restricted to scoped capabilities (`read_project`, `read_vault`, `write_draft`, `read_brand_kit`, `queue_media_job`, `render_local`, `propose_schedule`, `read_credits`). `validateAgentPermissions` rejects:
- `service_role`
- `bypass_plan_gate`
- `self_approve_publish`
- `direct_billing_write`
- `arbitrary_shell_exec`

## Routing, PlanGate & Data Security
- **`HIDDEN_PATHS` (`src/lib/hidden-features.ts`):** `/marketplace` remains hidden while `/agents` was unhidden to expose Screen 23 cleanly behind `PlanGate` (`pro` tier preserved in `src/lib/plan-access.ts`).
- **Supabase RLS (`supabase/migrations/20261202000200_phase07_vault_series_automation.sql`):** All 8 additive tables enable RLS with owner-only `auth.uid() = user_id` policies.
- **External Inputs & Repos:** SSRF protection (`assertSafeExternalMediaUrl`), metadata-only GitHub inspection (no `git clone`, no script execution), and prompt-injection filtering (`sanitizeExternalVaultText`).
