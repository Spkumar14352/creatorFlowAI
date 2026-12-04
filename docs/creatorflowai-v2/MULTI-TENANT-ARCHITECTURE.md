# CreatorFlowAI V2 — Multi-Tenant Architecture (Phase 17)

**Last Updated:** 2026-12-03  
**Strategy:** API-First · Native-Ready · Cost-Controlled · Vercel-Compatible · Multi-Tenant · Security-First · Human-Controlled Automation  
**Primary Modules:** [`enterprise-multitenant.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-multitenant.ts), [`enterprise-collaboration.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-collaboration.ts), [`enterprise-finops.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-finops.ts), [`20261202000800_phase17_teams_agencies_enterprise.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000800_phase17_teams_agencies_enterprise.sql)

## 1. Four Supported Workspace Types
1. **`personal`:** Individual creator account & wallet, preserved untouched with `owner_user_id` isolation.
2. **`team`:** Internal collaborative workspace for content teams sharing members, projects, and org wallets.
3. **`agency`:** Multi-client agency workspaces enforcing strict isolation between independent clients (`Client A..D`), Brand Kits, media collections, and review portals.
4. **`organization`:** Umbrella organization governance spanning multiple workspaces, seats, budget allocations, white-label config, and immutable audit trails.

## 2. Authoritative Isolation Boundaries
- `validateWorkspaceAccess()` rejects any client-supplied `workspaceId` lacking an active verified membership on an `active` organization.
- `createWorkspaceSwitchController()` increments a monotonic `switchEpoch` on every switch and drops stale async responses whose epoch or workspace does not match the active context.
- PostgreSQL RLS policies use `public.is_org_member(org_id, auth.uid())`, append-only audit triggers, and last-owner protection triggers.
