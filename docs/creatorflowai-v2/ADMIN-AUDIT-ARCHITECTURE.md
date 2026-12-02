# CreatorFlowAI V2 — Admin Audit Trail & Append-Only Security Architecture

**SQL Migration:** [`supabase/migrations/20261202000400_phase09_commercial_admin.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000400_phase09_commercial_admin.sql)  
**Application Audit Service:** `createAdminGovernanceService()` in [`src/lib/production/admin-governance.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/admin-governance.ts)

## 1. Append-Only Database Guarantee
- `public.admin_audit_logs` stores `audit_id`, `actor_user_id`, `actor_role`, `action`, `target_table`, `target_id`, `reason`, `previous_summary`, `new_summary`, `correlation_id`, `outcome` (`allowed` | `denied`), `created_at`.
- Database trigger `trg_admin_audit_append_only` invokes `public.prevent_audit_mutation()`, raising an explicit exception (`append-only table; UPDATE and DELETE are forbidden`) on any modification attempt.
- RLS enforces `public.is_admin(auth.uid())` for admin reads and server/service-role inserts.

## 2. Automatic Secret Redaction
Before any audit record is stored in memory or PostgreSQL, `redactSensitiveText` strips:
- API keys (`sk-*` -> `[REDACTED_KEY]`)
- Razorpay keys (`rzp_test_*` / `rzp_live_*` -> `[REDACTED_RZP_KEY]`)
- Bearer tokens (`Bearer ...` -> `Bearer [REDACTED_TOKEN]`)
