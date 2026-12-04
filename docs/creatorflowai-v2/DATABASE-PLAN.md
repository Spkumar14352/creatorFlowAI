# CreatorFlowAI V2 — Database Plan & Additive Migrations

**Draft Migration Series:** [`20261202000100`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000100_phase03_production_foundation.sql) through [`20261202000700`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000700_phase16_cost_benchmarks.sql)  
**Execution Status:** **Prepared Locally Only (NOT executed against production database)**

## 1. Existing Tables Reused (Zero Duplication)
Audited against `src/integrations/supabase/types.ts` and `supabase/migrations/`:
- `generation_jobs`, `render_jobs`, `generated_assets`, `asset_library`
- `raw_video_outputs`, `narration_versions`, `subtitle_versions`, `final_video_exports`
- `credit_ledger`, `pricing_plans` (`active`), `credit_packs`, `provider_status`
- `projects`, `project_scenes`, `characters`, `dialogue_lines`, `lip_sync_jobs`, `scheduled_posts`, `platform_connections`

## 2. Draft Additive Migrations (`000100..000700`)
- **`20261202000100_phase03_production_foundation.sql`:** Extends `generation_jobs` & `generated_assets`; creates `production_workflows`, `production_workflow_steps`, `approval_records`; adds `guard_profile_sensitive_columns()` trigger (`trg_guard_profile_sensitive_columns`) protecting `user_credits`, `lifetime_credits`, `is_admin`, `role` on `profiles`; drops self-write subscription policies. Embedded rollback SQL included.
- **`20261202000200_phase07_vault_series_automation.sql`:** Extends `asset_library` & `brand_kits`; creates owner-RLS tables `vault_collections`, `vault_resources`, `content_series`, `series_episodes`, `workflow_templates`, `comment_automation_rules`, `comment_delivery_logs`, `user_notifications`.
- **`20261202000300_phase08_export_publish_analytics.sql`:** Extends `scheduled_posts`; creates owner-RLS tables `export_packages`, `publishing_jobs`, `analytics_snapshots`.
- **`20261202000400_phase09_commercial_admin.sql`:** Creates `pricing_plan_proposals`, `provider_spending_limits`, `usage_metering_records`, `admin_audit_logs` (append-only `prevent_audit_mutation()` trigger, `public.is_admin(auth.uid())` RLS).
- **`20261202000500_phase14_growth_marketing.sql`:** Creates `marketing_campaigns`, `marketing_articles` (public read when `status='published' AND approved_by_admin_id IS NOT NULL`), `marketing_leads`, `email_suppressions`, `referral_codes` (`program_active DEFAULT FALSE`), `referral_events` (`referrer_user_id <> referred_user_id`), `affiliate_profiles`, `affiliate_conversions`, `attribution_events` (RLS enabled, `service_role`-only), `customer_testimonials`.
- **`20261202000600_phase15_automation_publishing.sql`:** Creates `content_factories`, `workflow_definitions`, `agent_task_runs`, `connected_social_accounts`, `vault_delivery_links`, `webhook_event_receipts`, `engagement_inbox_items`.
- **`20261202000700_phase16_cost_benchmarks.sql`:** Creates admin-RLS `ai_model_pricing_versions`, `ai_model_benchmarks`, `provider_reliability_state`, and owner-RLS `scoped_asset_reuse_cache`.
- **`20261202000800_phase17_teams_agencies_enterprise.sql`:** Creates RLS-enforced multi-tenant tables (`organizations`, `workspaces`, `agency_clients`, `organization_memberships`, `team_invitations`, `project_tasks`, `collaborative_revisions`, `review_comments`, `client_review_links`, `multi_stage_approvals`, `organization_wallets`, `organization_budget_allocations`, `organization_audit_logs`), `public.is_org_member()`, `prevent_last_org_owner_removal()` trigger, `prevent_org_audit_mutation()` append-only trigger, and optional manual-only `backfill_personal_workspaces_idempotent()` (NEVER auto-executed on production customers).

## 3. Phase 16 Consolidated Audit Findings
- **Verified Baseline Dependencies Present:** `profiles` (`user_credits`, `lifetime_credits`, `is_admin`, `role`), `projects`, `subscriptions`, `pricing_plans` (`active`), `generation_jobs`, `raw_video_outputs`, `brand_kits`, `templates`, `asset_library`, `platform_connections`, `scheduled_posts`, and functions `public.is_admin(uuid)`, `public.has_role(uuid, app_role)`, `public.reserve_credits`, `public.finalize_credits`, `public.refund_credits_by_ledger`, `public.tg_set_updated_at`.
- **Critical Pre-Apply Caveat (`20261202000100` `guard_profile_sensitive_columns()`):** Checks `auth.role() <> 'service_role'`. Server routes calling via `supabaseAdmin` (`service_role` JWT) pass cleanly, **but any browser-invoked `SECURITY DEFINER` RPC that updates `profiles.user_credits` reads caller JWT `'authenticated'` and would fail with `protected_profile_columns_require_server_role`** unless invoked via `supabaseAdmin` or relaxed explicitly before production rollout.
- **Local Isolation Testing Boundary:** Neither `supabase` CLI nor `docker` is installed on this host, so all 7 migrations were audited statically against baseline migrations and generated TypeScript schema types; isolated staging DB test remains pending owner apply.
