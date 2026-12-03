# CreatorFlowAI V2 — Agency Client Management Architecture (Phase 17)

**Last Updated:** 2026-12-03  
**Source:** `createAgencyClientManager` in [`enterprise-collaboration.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-collaboration.ts)  
**UI Sub-Screens:** `34F/34G Agency Clients` inside [`EnterpriseWorkspaceHub.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/enterprise/EnterpriseWorkspaceHub.tsx)

## Tenant Isolation Rules
- Each client binds to its own `agency` workspace (`client.workspaceId`, `client.orgId`).
- `getClientForActor()` requires an active org membership with workspace access AND either `org_owner`/`org_admin` privilege or explicit assignment (`assignedMemberIds` / `projectManagerId`).
- Synthetic agency fixtures (`ProdXStore Creative Agency`: `Client A — Educational YouTube Channel`, `Client B — Technology Business`, `Client C — E-commerce Brand`, `Client D — Regional Media Channel`) are clearly flagged `isSyntheticFixture: true`.
