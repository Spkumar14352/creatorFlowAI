# CreatorFlowAI V2 — Human Approval Center & Notifications Specification

**Status:** Implemented & Verified (`tests/phase07/phase07-ecosystem.test.ts`)  
**Engines:** `src/lib/production/human-approvals.ts`, `src/lib/production/notifications-store.ts`  
**UI Surfaces:** `Approvals & Schedule` tab in Screen 19 (`/series`) + header `NotificationsMenu` in `src/components/app-shell.tsx`

## Cryptographic Artifact-Hash Integrity
1. Submitting a `script`, `storyboard`, `thumbnail`, `final_render`, `publish_package`, or `comment_reply` computes a normalized content hash (`artifactHash`).
2. Approving or rejecting checks `reviewerIsHuman === true` and `expectedArtifactHash === item.artifactHash`.
3. **Automatic Edit Invalidation:** Submitting a newer edited version immediately flips any prior `approved` checkpoint on that artifact to `invalidated_by_edit`, preventing stale unreviewed versions from ever being scheduled or published.
4. **Shell Notifications Integration:** Workflow/approval milestones emit persistent browser notifications readable directly inside `AppShell`'s header bell menu.
