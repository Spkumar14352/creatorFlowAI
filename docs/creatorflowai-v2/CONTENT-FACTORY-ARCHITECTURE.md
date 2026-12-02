# CreatorFlowAI V2 — Content Factory Multi-Output Architecture

**Status:** Implemented & Unit/E2E Verified (`Scenario D` / `Workflow D`)  
**Engine:** `src/lib/production/content-factory.ts`  
**UI Surface:** `Content Factory` tab inside Screen 19 (`src/routes/_authenticated/series.tsx`)

## Multi-Output Pipeline From a Single Master Asset
- From one topic brief and optional `masterVisualAssetId` + active `BrandKitProfile`, generates 7 coordinated derivative drafts:
  1. `long_video` (16:9)
  2. `short_reel` (9:16)
  3. `carousel` (1:1 5-slide outline)
  4. `thumbnail_brief` (16:9 brand-colored brief)
  5. `voiceover_script` (localized narration draft)
  6. `linkedin_post`
  7. `instagram_caption`
- Every generated draft links back to `reusesMasterAssetId` (eliminating duplicate visual rendering costs) and carries `requiresApproval: true` before publishing.
