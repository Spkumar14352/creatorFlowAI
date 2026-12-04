# CreatorFlowAI V2 — Team Invitation Architecture (Phase 17)

**Last Updated:** 2026-12-03  
**Source:** `createInvitation`, `revokeInvitation`, `acceptInvitation` in [`enterprise-multitenant.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-multitenant.ts)

## Security Design
- Cryptographic single-use tokens stored exclusively as **SHA-256 digests** (`token_hash` UNIQUE).
- States enforced: `pending | accepted | expired | revoked`.
- Checks accepting user's normalized email identity against invited email (`accepting_user_email_mismatch` rejected), blocks duplicate active memberships, and records `invitation.created` / `invitation.revoked` / `invitation.accepted` audit events.
- **Zero real customer emails sent** during local development (`mockEmailDelivered: true`).
