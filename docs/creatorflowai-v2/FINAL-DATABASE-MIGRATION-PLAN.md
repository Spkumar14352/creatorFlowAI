# CreatorFlowAI V2 — Final Sequential Database Migration Plan

> **Important:** None of the additive migrations `20261202000100..20261202000900` have been pushed to live Supabase (`supabase` CLI and Docker are absent locally). Apply them sequentially ONLY after taking a full `pg_dump` backup and testing in an isolated staging project first.

| Sequence | Migration File | Purpose & Scope |
|---|---|---|
| 1 | `20261202000100_phase03_production_foundation.sql` | Lease/retry columns on `generation_jobs`, asset lineage, `production_workflows`, RLS triggers (`R-01`, `R-02`) |
| 2 | `20261202000200_phase07_vault_series_automation.sql` | Virtual Vault items, Content Series episodes, automation workflows & agent runs |
| 3 | `20261202000300_phase08_export_publish_analytics.sql` | Export center bundles, FlowPublish packages & analytics metric tables |
| 4 | `20261202000400_phase09_commercial_admin.sql` | `pricing_plan_proposals`, `provider_spending_limits`, `usage_metering_records`, append-only `admin_audit_logs` |
| 5 | `20261202000500_phase14_growth_marketing.sql` | Organic blog drafts, marketing campaigns, attribution events & referral/affiliate anti-fraud guard tables |
| 6 | `20261202000600_phase15_automation_publishing.sql` | Advanced orchestrator DAG runs, OAuth token envelope metadata, delivery logs |
| 7 | `20261202000700_phase16_cost_benchmarks.sql` | Benchmark records, model cost discrepancies & migration simulation snapshots |
| 8 | `20261202000800_phase17_teams_agencies_enterprise.sql` | `organizations`, `workspaces`, `agency_clients`, `organization_memberships`, 12-role RBAC, client portal links, shared org ledger |
| 9 | [`20261202000900_phase18_scaling_indexes_workers.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000900_phase18_scaling_indexes_workers.sql) | High-scale composite indexes (`generation_jobs`, `credit_ledger`, `organization_memberships`, `project_tasks`, `usage_metering_records`), `production_workers`, `platform_emergency_controls`, `ops_alert_events` + commented Rollback Block |
