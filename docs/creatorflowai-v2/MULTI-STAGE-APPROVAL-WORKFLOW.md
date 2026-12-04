# CreatorFlowAI V2 — Multi-Stage Approval Workflow (Phase 17)

**Last Updated:** 2026-12-03  
**Source:** `configureApprovalStages`, `approveStage`, `invalidateProjectApprovalsOnEdit`, `assertPublishAuthorizationValid` in [`enterprise-collaboration.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-collaboration.ts)

## Ordered Stages & Hash Re-Validation
- Supports ordered checkpoints across `script_review`, `qa_review`, `client_review`, `publishing_metadata_review`, and `final_publish_authorization`.
- Enforces prior stage completion and role permissions per stage.
- Any post-approval edit triggers `invalidateProjectApprovalsOnEdit()`, marking approved stages `stale` and forcing `assertPublishAuthorizationValid()` to reject stale publishing dispatches.
