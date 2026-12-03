# CreatorFlowAI V2 — Internal Marketing Studio & Brand Asset Architecture (§8, §25)

- **Workspace Isolation (`INTERNAL_MARKETING_BRAND_KIT`):** Internal ProdXStore/CreatorFlowAI promo campaigns (`internal_prodxstore_marketing`) stay strictly segregated from private customer workspaces and projects (`neverAccessesCustomerWorkspaces: true`).
- **Engine Reuse:** Reuses FlowEditor (`flow-editor.ts`), FlowRender (`flow-render.server.ts`), FlowAudio (`flow-audio-client.ts`), FlowSubtitle, FlowThumbnail, FlowCarousel, and FlowAutomation cleanly.
- **Scenario A Verified Local Artifact Output:** Generated `.local-artifacts/phase14/creatorflow-promo-test.mp4` (`54,884` B) and `creatorflow-promo-thumbnail.png` (`35,092` B) via deterministic FFmpeg/FFprobe at `INR 0` spend.
