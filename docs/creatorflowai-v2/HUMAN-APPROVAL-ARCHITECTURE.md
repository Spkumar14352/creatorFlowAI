# CreatorFlowAI V2 — Human Approval Center Architecture (Phase 07–08)

**Engines:** `src/lib/production/human-approvals.ts`, `src/lib/production/flow-publish.ts`  
**UI Surfaces:** `/series` (`Approvals & Schedule`), `/approvals` (`Approval Center & QA Checklist`)

## Exact-Version Approval Enforcement
- Publishing approvals snapshot `projectId`, `finalRenderAssetId`, `finalRenderHash`, `thumbnailHash`, `metadataHash`, `platform`, `connectionId`, `visibility`, `scheduledAtUtcIso`, and `approverId` into `exactApprovalHash`.
- Automated agents cannot call `approveDraftExactVersion` (`approverIsHuman: false` throws security error).
- Editing any media output, thumbnail, title, description, visibility, or schedule automatically flips `approvalState` to `"reapproval_required"`, blocking publishing until a human re-approves the new version hash.
- Separates automated technical checks (`file_integrity`, `thumbnail_ready`, `metadata_complete`, `account_active`) from human editorial/rights judgment (`content_rights`, `ai_disclosure`, `exact_approval`).
