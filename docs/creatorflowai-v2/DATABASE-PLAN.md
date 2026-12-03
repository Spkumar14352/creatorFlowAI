# CreatorFlowAI V2 — Database Plan & Phase 03 Additive Migration

**Draft Migration File:** [`supabase/migrations/20261202000100_phase03_production_foundation.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000100_phase03_production_foundation.sql)  
**Execution Status:** **Prepared Locally Only (NOT executed against production database)**

## 1. Existing Tables Reused (Zero Duplication)
Audited against `src/integrations/supabase/types.ts` and `supabase/migrations/`:
- `generation_jobs` (reused for all queue states via `queued | validating | processing | rendering | uploading | completed | failed | cancelled`)
- `render_jobs`, `generated_assets`, `asset_library`
- `raw_video_outputs`, `narration_versions`, `subtitle_versions`, `final_video_exports`
- `credit_ledger`, `pricing_plans`, `credit_packs`, `provider_status`
- `projects`, `project_scenes`, `characters`, `dialogue_lines`, `lip_sync_jobs`, `scheduled_posts`

## 2. Additive Changes in Draft Migration
1. **`public.generation_jobs` columns + indexes:** Adds `engine_id`, `model_id`, `workspace_id`, `scene_id`, `priority`, `max_retries`, `worker_lease_owner`, `worker_lease_expires_at`, `estimated_provider_usd`, `actual_provider_usd`, `uncertain_completion`, plus queue-claim & stale-lease partial indexes.
2. **`public.generated_assets` columns + index:** Adds `workspace_id`, `mime_type`, `byte_size`, `width`, `height`, `duration_sec`, `fps`, `engine_id`, `model_id`, `license_info`, `version`, `parent_asset_ids`, `is_original_source`.
3. **New orchestration tables (missing in baseline):** `public.production_workflows`, `public.production_workflow_steps`, and `public.approval_records` with user-scoped RLS policies (`auth.uid() = user_id`).
4. **Security Hardening (Risks R-01 & R-02):** Adds `trg_guard_profile_sensitive_columns` blocking non-service-role client updates to `user_credits`, `lifetime_credits`, `is_admin`, `role`, and drops self-write RLS policies `"Users insert own subscription"` / `"Users update own subscription"`.

## 3. Approval & Rollback Policy
Apply only in a local Supabase instance or staging project after owner review. Rollback SQL is embedded at the bottom of the migration file.

## Phase 07 Additive Migration (Draft Only)
- File: `supabase/migrations/20261202000200_phase07_vault_series_automation.sql`
- Reuses existing tables (`asset_library`, `brand_kits`, `templates`, `research_reports`, `projects`, `generation_jobs`, `production_workflows`, `approval_records`).
- Adds additive DAM & voice columns (`asset_library.folder_name`, `asset_library.content_hash`, `asset_library.deleted_at`, `brand_kits.voice_language_defaults`).
- Creates RLS-enforced (`auth.uid() = user_id`) tables: `vault_collections`, `vault_resources`, `content_series`, `series_episodes`, `workflow_templates`, `comment_automation_rules`, `comment_delivery_logs`, and `user_notifications`.
- Status: **Draft SQL only — not executed against production**.

## Phase 08 Additive Migration (Draft Only)
- File: `supabase/migrations/20261202000300_phase08_export_publish_analytics.sql`
- Reuses existing tables (`scheduled_posts`, `final_video_exports`, `approval_records`, `platform_connections`, `analytics_events`, `usage_history`).
- Adds `exact_approval_hash`, `timezone`, `scheduling_mode`, `idempotency_key` to `scheduled_posts`.
- Creates RLS-enforced (`auth.uid() = user_id`) tables: `export_packages`, `publishing_jobs`, and `analytics_snapshots`.
- Status: **Draft SQL only — never auto-applied to production**.

## Phase 09 Additive Migration (Draft Only)
- File: `supabase/migrations/20261202000400_phase09_commercial_admin.sql`
- Reuses existing tables (`profiles`, `subscriptions`, `pricing_plans`, `credit_packs`, `credit_ledger`, `payments`, `user_roles`, `webhook_events`, `usage_history`).
- Creates RLS-enforced (`public.is_admin(auth.uid())`) tables:
  - `pricing_plan_proposals` (`pending_owner_approval` default — never auto-mutates `pricing_plans`)
  - `provider_spending_limits` (per-generation, daily, monthly ceilings in `micro-USD`, plus `circuit_breaker_open`)
  - `usage_metering_records` (integer `estimated_micro_usd` / `confirmed_micro_usd`, `reconciliation_status`)
  - `admin_audit_logs` protected by append-only trigger `trg_admin_audit_append_only` (`prevent_audit_mutation()`) rejecting any `UPDATE` or `DELETE`.
- Status: **Draft SQL only — never auto-applied to production**.

## Phase 14 Additive Migration (Draft Only)
- File: `supabase/migrations/20261202000500_phase14_growth_marketing.sql`
- Creates RLS-enforced tables (`public.is_admin(auth.uid())` for admin tables, owner-scoped read-only for referrals/affiliates, public SELECT only when published & admin-approved for `marketing_articles` / `customer_testimonials`):
  - `marketing_campaigns`, `marketing_articles`, `marketing_leads`, `email_suppressions`, `referral_codes` (`program_active DEFAULT FALSE`), `referral_events` (`CHECK (referrer_user_id <> referred_user_id)`), `affiliate_profiles`, `affiliate_conversions` (`pending_payout_disabled`), `attribution_events`, `customer_testimonials`.
- Status: **Draft SQL only — never auto-applied to production**.

## Phase 15 Additive Migration (Draft Only)
- File: `supabase/migrations/20261202000600_phase15_automation_publishing.sql`
- Creates RLS-enforced tables (`auth.uid() = user_id` owner checks & `UNIQUE (user_id, event_idempotency_key)` idempotency):
  - `content_factories`, `workflow_definitions`, `agent_task_runs`, `connected_social_accounts` (confidential tokens kept server-only), `vault_delivery_links` (`revoked` / `expires_at` enforced on public SELECT), `webhook_event_receipts`, `engagement_inbox_items`.
- Status: **Draft SQL only — never auto-applied to production**.

## Phase 16 Additive Migration (Draft Only)
- File: [`supabase/migrations/20261202000700_phase16_cost_benchmarks.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000700_phase16_cost_benchmarks.sql)
- Creates RLS-enforced tables (`public.is_admin(auth.uid())` for admin tables and `auth.uid() = user_id` owner scoping for workspace reuse cache):
  - `ai_model_pricing_versions` (`UNIQUE (model_id, effective_date, model_version)`, integer `provider_price_micro_usd`, `min_billed_floor_units`)
  - `ai_model_benchmarks` (tracks `weighted_category_score`, `estimated_micro_usd`, `confirmed_micro_usd`, explicit `is_simulated_or_mock`)
  - `provider_reliability_state` (`success_count`, `failure_count`, `consecutive_failures`, `uncertain_billing_holds`, `failed_expense_micro_usd`, `circuit_open`)
  - `scoped_asset_reuse_cache` (`cache_key`, `model_id`, `model_version`, `prompt_version`, `avoided_micro_usd`, `revoked`, `expires_at`)
- Status: **Draft SQL only — never auto-applied to production**.
