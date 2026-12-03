# CreatorFlowAI V2 — Social Platform Capability Matrix (Phase 08)

| Platform | Official API | Required Account Type | Scheduling Mode | Comment-to-DM | Analytics API | Phase 08 Status |
|---|---|---|---|---|---|---|
| **YouTube** | Yes (Data API v3 + Analytics) | Google / YouTube Channel | `platform_native` (`publishAt`) | **No** (`public_reply_only`) | Yes | **Mock verified** (`social-publish.server.ts` present) |
| **Instagram** | Yes (Meta Graph API) | Business / Creator linked to Page | `creatorflow_managed` | Yes (after Meta review) | Yes (Insights) | **Mock verified** (`social-publish.server.ts` present) |
| **Facebook Pages** | Yes (Meta Graph API) | Facebook Page only | `platform_native` | Yes (Pages Messaging) | Yes (Page Insights) | **Mock verified** (`social-publish.server.ts` present) |
| **LinkedIn** | Yes (Community/Share API) | Member / Organization Page | `creatorflow_managed` | **No** | Member analytics restricted | **Adapter implemented** |
| **TikTok** | Yes (Content Posting API) | Creator / Business + App audit | `manual_reminder` | **No** | Unavailable locally | **Credentials required** |
| **X (Twitter)** | Paid API tiers required | Developer Paid Tier | `manual_reminder` | **No** | Paid tier required | **Credentials required** |
