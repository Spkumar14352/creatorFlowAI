# CreatorFlowAI V2 — YouTube Integration Plan & Proposal (§18, §41)

- **Current Status:** **Mock Verified (`createFlowPublishEngine`, `createSocialAccountVault`) — Live Integration Held Pending Owner Approval**
- **Official Docs:** `https://developers.google.com/youtube/v3`
- **Google Cloud Requirements:** OAuth 2.0 Web Client + PKCE, OAuth Consent Screen App Verification, redirect `https://<domain>/api/oauth/youtube/callback`, scopes `youtube.upload`, `youtube.readonly`, `yt-analytics.readonly`, YouTube Data API v3 daily quota monitoring.
- **Capability Honesty:** Supports title/desc/tags, privacy (`private`/`unlisted`/`public`), `publishAt` native scheduling, and **mandatory synthetic-content disclosure flag**; **does NOT support automated private comment->DM** (routes keyword replies to approved public comment drafts / Vault links).
- **Controlled Initial Test:** Unlisted/private upload to owner-authorized test channel only (`$0` API fee; quota-bound).
