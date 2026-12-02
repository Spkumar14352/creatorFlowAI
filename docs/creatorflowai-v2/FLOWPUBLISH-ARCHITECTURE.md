# CreatorFlowAI V2 — FlowPublish Architecture (Screen 21)

**Engine:** `src/lib/production/flow-publish.ts` (aligns with existing `src/lib/publishing.functions.ts` and `src/lib/social-publish.server.ts`)  
**Route:** `src/routes/_authenticated/approvals.tsx` (`/approvals`, gated under `PlanGate` `creator` tier alongside `/connections`)

## Safeguards & Lifecycle
1. **Simulated Safe Execution (`INR 0` Spend):** Phase 08 connects mock OAuth accounts (`connectMockAccount`) and runs `executeMockPublishJob` (`simulated_published`) with zero live outbound platform posts.
2. **Exact-Version Approval Lock:** Binds `projectId`, `finalRenderAssetId`, `finalRenderHash`, `thumbnailHash`, `title`, `description`, `platform`, `connectionId`, `visibility`, `scheduledAtUtcIso`, and `approverId`. Modifying any approved field immediately invalidates prior approval (`reapproval_required`).
3. **Duplicate Prevention & Timeout Reconciliation:** Rejects duplicate publishes via `idempotencyKey` (`duplicateBlocked: true`) and routes ambiguous timeouts to `reconciliation_required`.
4. **Expired/Disconnected Account Guard:** Halts publishing before submission whenever `connection.status !== "connected"`.
