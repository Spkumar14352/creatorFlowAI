# CreatorFlowAI V2 — Organization Role & 23-Permission Matrix (Phase 17)

**Last Updated:** 2026-12-03  
**Source:** `ORG_ROLE_METADATA`, `ALL_ORG_PERMISSIONS`, `ORG_PERMISSION_MATRIX` in [`enterprise-multitenant.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-multitenant.ts)

## Hard Security Separation
- Organization roles NEVER confer CreatorFlowAI global platform admin privileges (`canAccessGlobalPlatformAdmin()` strictly requires platform flag).
- Deny-by-default on missing roles, unverified workspace/client scope, suspended orgs, or removed memberships.
- Covers all 12 roles (`org_owner`, `org_admin`, `finance_manager`, `project_manager`, `content_strategist`, `scriptwriter`, `designer`, `video_editor`, `reviewer`, `publishing_manager`, `viewer`, `external_client`) across all 23 capabilities (`workspace_manage` through `audit_log_read`).
