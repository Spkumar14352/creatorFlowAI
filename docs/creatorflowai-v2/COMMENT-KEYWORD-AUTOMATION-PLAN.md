# CreatorFlowAI V2 — Comment Keyword Resource Delivery Plan (Phase 07–08)

**Engine:** `src/lib/production/comment-automation.ts`  
**Integration Matrix:** `SOCIAL_PLATFORM_CAPABILITY_MATRIX` (`supportsCommentToDm`)

## Phase 08 Distribution Integration
- Links approved published content drafts + trigger keyword (`TOOLS`) + Virtual Vault collection links.
- Enforces platform boundaries: YouTube (`supportsCommentToDm: false`) routes cleanly to approved public comment replies only; Instagram/Facebook DMs remain gated behind Meta App Review (`mock sandbox` in Phase 08).
- Enforces exact idempotency-key dedupe, hourly rate limits, per-recipient cooldowns, and opt-out suppression (`0` live outbound comments/DMs sent).
