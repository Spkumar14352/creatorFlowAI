# CreatorFlowAI V2 — Workspace Ownership Model (Phase 17)

**Last Updated:** 2026-12-03

| Resource Entity | Primary Scope Owner | Cross-Tenant Guard |
|---|---|---|
| Personal Projects, Media, Wallet, Subscriptions | `auth.uid()` (`workspaceType = "personal"`) | Never auto-merged with Organization entities |
| Workspaces (`team`, `agency`, `organization`) | `organizations.id` + `workspaces.id` | Validated via `validateWorkspaceAccess` & `is_org_member()` |
| Agency Clients & Brand Kits | `org_id` + `workspace_id` + `client_id` | Assigned PM/member checks block cross-client access |
| Tasks, Revisions, Comments | `workspace_id` + `project_id` | Comments separated via `visibility: "internal_team" | "client_visible"` |
| Shared Org Wallet & Budgets | `payerKey = "org:<orgId>"` | 9-layer ceilings verified before atomic deduction |
| Org Audit Logs | `org_id` | Append-only trigger `prevent_org_audit_mutation()` |
