# CreatorFlowAI V2 — Admin RBAC & Permission Matrix

**Enforced In Code:** `checkAdminPermission` in [`src/lib/production/admin-governance.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/admin-governance.ts)  
**Enforced In UI & DB:** `access?.isAdmin` guard (`src/routes/_authenticated/admin.index.tsx`) + `public.is_admin(auth.uid())` RLS (`supabase/migrations/20261202000400_phase09_commercial_admin.sql`)

| Action / Capability | `owner_super_admin` | `finance_admin` | `operations_admin` | `support_admin` | `platform_admin` |
|---|---|---|---|---|---|
| `view_business_overview` | Allowed | Allowed | Allowed | Allowed | Allowed |
| `propose_pricing_change` | Allowed | Allowed | Denied | Denied | Denied |
| `approve_pricing_change` | **Allowed Only** | Denied | Denied | Denied | Denied |
| `assign_admin_role` | **Allowed (non-self)** | Denied | Denied | Denied | Denied |
| `issue_refund_or_credit_adjust` | Allowed | Allowed | Denied | **Denied** | Denied |
| `manage_provider_or_limit` | Allowed | Denied | Allowed | Denied | Denied |
| `recover_or_cancel_job` | Allowed | Denied | Allowed | Denied | Denied |
| `manage_feature_flag` | Allowed | Denied | Allowed | Denied | Allowed |
| `manage_coupon` | Allowed | Allowed | Denied | Denied | Denied |
| `view_support_ticket` | Allowed | Denied | Denied | Allowed | Allowed |
| `read_audit_logs` | Allowed | Allowed | Denied | Denied | Denied |

## Anti-Privilege-Escalation Rule
- `assign_admin_role` with `targetUserId === actorUserId` is **unconditionally rejected**, even for `owner_super_admin`.
