# CreatorFlowAI V2 — Restricted Client Approval Portal (Phase 17)

**Last Updated:** 2026-12-03  
**Route:** `/review/$token` (`34I`) in [`review.$token.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/review.$token.tsx) · Core Logic: `createClientPortalAndApprovals` in [`enterprise-collaboration.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-collaboration.ts)

## Security & Isolation Guarantees
- Accessible only via scoped, revocable, expiring review links bound to `orgId`, `clientId`, `projectId`, `artifactId`, and `artifactVersionHash`.
- Displays agency white-label branding (while preserving platform notices), video preview, captions, and **`client_visible` comments only**.
- Strictly excludes internal provider costs, profit margins, wallet balances, internal comments, other clients, private DAM, and credentials (`exposesInternalFinancials: false`).
- Approving a version binds to `artifactVersionHash` and returns `grantsPublishingAuthority: false`, `grantsGenerationSpendAuthority: false`.
