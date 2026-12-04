# CreatorFlowAI V2 — Database Scaling Plan & Draft Migration 000900

**Draft SQL:** [`20261202000900_phase18_scaling_indexes_workers.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000900_phase18_scaling_indexes_workers.sql)  
*(DRAFT ONLY — not applied to production automatically; requires owner backup + staging verification first.)*

## 1. Additive Composite Indexes Prepared in `000900`
1. `idx_generation_jobs_workspace_status_created` (`workspace_id, status, created_at ASC` WHERE `status IN ('queued', 'processing')`) — accelerates multi-tenant fair worker polling.
2. `idx_credit_ledger_user_status_created` (`user_id, status, created_at DESC`) — speeds balance & settlement reconciliation queries.
3. `idx_org_memberships_user_status_org` (`user_id, status, org_id`) — eliminates RBAC membership lookup scans across workspaces.
4. `idx_project_tasks_org_status_deadline` (`org_id, status, deadline_at ASC`) — supports agency Kanban/deadline queries.
5. `idx_usage_metering_provider_recon_created` (`provider, reconciliation_status, created_at DESC`) — speeds FinOps reconciliation.

## 2. New RLS-Protected Operational Tables (Draft)
- `production_workers` (admin read + `service_role` manage).
- `platform_emergency_controls` (singleton `id=1`, `public.is_admin(auth.uid())` protected).
- `ops_alert_events` (alert deduplication log, admin-restricted).
- Includes complete commented **Rollback Script** inside `20261202000900_phase18_scaling_indexes_workers.sql`.
