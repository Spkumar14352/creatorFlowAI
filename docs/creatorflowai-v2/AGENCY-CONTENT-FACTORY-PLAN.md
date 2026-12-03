# CreatorFlowAI V2 — Agency Content Factory Plan (Phase 17)

**Last Updated:** 2026-12-03  
**Source:** `configureClientFactory`, `validateQueuedAgentExecution`, `registerConnectedAccount`, `assertAuthorizedAccountPublish` in [`enterprise-finops.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-finops.ts)

## Multi-Client Automation Isolation
- Supports independent per-client schedules (`Client A` Telugu EdTech Daily, `Client B` Product Demos Weekly, `Client C` English Reels, `Client D` Multilingual Documentaries) bound to distinct `workspaceId`, `brandKitId`, `spendingLimitCredits`, `allowedAgentCodes`, and `authorizedDestinationIds`.
- Queued AI agents re-validate initiating member active status at dispatch (`validateQueuedAgentExecution`) — halting execution if the member was removed unless a separate valid org actor exists. Connected publishing accounts enforce per-client isolation & halt immediately on `disconnected` / `revoked`.
