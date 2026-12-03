# CreatorFlowAI V2 — Social OAuth & Security Configuration Guide

**Server Modules:** `src/lib/oauth-providers.server.ts`, `src/lib/oauth-user.functions.ts`, `src/lib/oauth-crypto.server.ts`

## Security Architecture
- **OAuth State & Least-Privilege Scopes:** All state nonces, PKCE challenges, token exchanges, encrypted token storage (`oauth_crypto`), and refreshes execute strictly server-side.
- **No Browser Token Exposure:** Access/refresh tokens are never stored in `localStorage` or returned in browser bundles.
- **App Review & Credential Prerequisites Before Live Activation (Phase 09+):**
  - **YouTube:** Google Cloud OAuth Consent Screen + `youtube.upload` scope audit for public uploads (unverified Google apps lock uploads to private).
  - **Instagram / Facebook:** Meta App Review approval for `instagram_content_publish`, `pages_manage_posts`, `instagram_manage_insights`, and `pages_messaging`.
  - **LinkedIn / TikTok / X:** Explicit developer portal app approval or paid API tier.
- **Phase 08 State:** Mock connections and simulated token expiry/reconnect controls are active cleanly in Screen 21 (`/approvals`) with **0 real OAuth credentials requested or stored**.
