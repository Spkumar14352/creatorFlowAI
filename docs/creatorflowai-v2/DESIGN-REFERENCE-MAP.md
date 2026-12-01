# CreatorFlowAI V2 — Design Reference Map

Verified counts in `design-references/`:
- **Folders:** 25 numbered module folders (`01` through `25`)
- **Total PNGs:** 52
- **Breakdown:** 25 primary `Dark.png`, 14 primary `Light.png`, 2 `Light-Supplementary.png` (Screens `01` and `22`), 11 `supplementary/*.png`

## Coverage & Reconciliation Matrix

| # | Folder | Dark | Light | Mobile | Implementation Status | Key Reconciliation / Guardrail Notes |
|---|---|---|---|---|---|---|
| 01 | `01-Main-Dashboard` | `Dark.png` (1672×941) | `Light-Supplementary.png` (1097×724) | Derive | **Implemented (Phase 01)** | Used `Dark.png` as canonical layout (`dashboard.tsx`, `app-shell.tsx`); derived Light (`#F6F7FB`) & Mobile (`390×844`) from shared V2 semantic tokens. |
| 02 | `02-Create-New-Project` | `Dark.png` (1084×724) | `Light.png` (1088×724) | Derive | **Implemented (Phase 02)** | Implemented unified Quick/Advanced responsive layout in `src/routes/_authenticated/create.tsx` with draft saving (`0 credits`), EN/TE/HI support, upload validation, and credit estimator. |
| 03 | `03-Projects-Workspace` | `Dark.png` (1487×1058) | `Light.png` (1487×1058) | Derive | **Implemented (Phase 02)** | Implemented standardized Grid/List workspace in `src/routes/_authenticated/projects.index.tsx` with folders, brand kits, favorites, filters, sort, and preserved `PlanGate` + `useProjectDelete`. |
| 04 | `04-AI-Assistant` | `Dark.png` (1487×1058) | `Light.png` (1487×1058) | Derive | **Implemented (Phase 02)** | Implemented in `src/routes/_authenticated/assistant.tsx` backed by `src/lib/engines/flow-writer.ts` mock engine; preserves real credit disclosures (`0 credits` draft creation) and explicit approval controls. |
| 05 | `05-AI-Video-Studio` | `Dark.png` (1080×724) | `Light.png` (1092×724) | Derive | Planned (Phase 04) | Cropped paired render; expose only real provider capabilities. |
| 06 | `06-Documentary-Studio` | `Dark.png` (1536×1024) | `Light.png` (1487×1058) | Derive | Planned (Phase 04) | Keep chaptered production and source citation separation. |
| 07 | `07-Script-and-Story-Editor` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | Planned (Phase 04) | Verify Telugu/Hindi/English Unicode font shaping. |
| 08 | `08-Storyboard-and-Blueprint-Editor` | `Dark.png` (1672×481) | `Light.png` (1672×460) | Derive | Planned (Phase 04) | Cropped from stacked render (reduced height); reference only. |
| 09 | `09-Professional-Video-Timeline-Editor` | `Dark.png` (1671×941) | Derive | Derive | Planned (Phase 05) | Partial/unapproved; provide practical mobile editor layout. |
| 10 | `10-Image-Studio` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 04) | Dark only; expose only verified model operations. |
| 11 | `11-Character-Studio` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 04) | Consistency scores are illustrative; require likeness consent. |
| 12 | `12-Thumbnail-Studio` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 05) | Label AI scores as estimates, never actual CTR. |
| 13 | `13-Carousel-and-Social-Post-Studio` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | Planned (Phase 05) | Keep consistent editor & export controls across themes. |
| 14 | `14-Voiceover-and-Audio-Studio` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 05) | Voice names/controls illustrative; disable unsupported controls. |
| 15 | `15-Subtitle-Studio` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 05) | Exclude decorative phone bezel; keep preview + word timing. |
| 16 | `16-Content-Research-and-SEO-Studio` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 07) | Volumes/trends illustrative; display source dates & estimates badge. |
| 17 | `17-Media-Library` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | Planned (Phase 07) | Use actual Supabase/IndexedDB asset metadata. |
| 18 | `18-Templates-and-Brand-Kits` | `Dark.png` (1276×462) | `Light.png` (1275×463) | Derive | Planned (Phase 07) | Cropped composite; add subpages for brand voice/audience/defaults. |
| 19 | `19-Content-Series-and-Automation-Studio` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | Planned (Phase 07) | `Virtual-Vault-Dark.png` is mislabeled Screen 20 in image; belongs here. |
| 20 | `20-Generation-Queue-and-Export-Center` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 08) | GPU/FlowRender numbers are mock; show truthful progress & supported exports. |
| 21 | `21-Approval-Center-and-Publishing-Studio` | `Dark.png` (1672×941) | Derive | Derive | Planned (Phase 08) | Disable Publish until exact-version approval passes server-side. |
| 22 | `22-Analytics` | `Dark.png` (1672×941) | `Light-Supplementary.png` (1672×941) | Derive | Planned (Phase 08) | Light-Supplementary is mislabeled Screen 20; label sample metrics explicitly. |
| 23 | `23-AI-Agent-Control-Center` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | Planned (Phase 07) | Distinguish planned vs. available agents; enforce least privilege. |
| 24 | `24-Pricing-Credits-Billing-and-Settings` | `Dark.png` (1536×1024) | `Light.png` (1536×1024) | Derive | Planned (Phase 09) | NEVER copy screenshot prices/balances/discounts; preserve Razorpay & DB pricing. |
| 25 | `25-Admin-Dashboard` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | Planned (Phase 09) | Separate server-authorized admin workspace; illustrative metrics only. |
