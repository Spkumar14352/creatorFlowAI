# CreatorFlowAI V2 — Approved Resource Delivery & Engagement Inbox Architecture (§§24–28)

- **Resource Delivery Portal (`createResourceDeliveryPortalStore`):** Publishes isolated single-link landing entries validated with SSRF guard `assertSafeExternalMediaUrl`, expiry timestamp check, and instant revocation (`revokeDeliveryPage`), while keeping the rest of the creator's private Virtual Vault hidden (`exposesPrivateVault: false`).
- **Webhook & Prompt-Injection Defense (`createEngagementInboxStore`):** Enforces cryptographic signature flag, `<=300s` replay timestamp window, per-workspace `eventIdempotencyKey` dedupe, whole-word keyword matching (`TOOLS`, `PROMPT`, `GUIDE`, `PDF`, `AI`, etc.), and strips prompt injection attempts routing suspicious comments to `manual_review`.
- **UI Workspace:** Integrated cleanly into Screen 21 [approvals.tsx](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/approvals.tsx) -> `Engagement Inbox` tab.
