# CreatorFlowAI V2 — Design Reference Map

Verified counts in `design-references/`:
- **Folders:** 25 numbered module folders (`01` through `25`)
- **Total PNGs:** 52
- **Breakdown:** 25 primary `Dark.png`, 14 primary `Light.png`, 2 `Light-Supplementary.png` (Screens `01` and `22`), 11 `supplementary/*.png`

## Coverage & Reconciliation Matrix

| # | Folder | Dark | Light | Mobile | Supplementary | Key Reconciliation / Guardrail Notes |
|---|---|---|---|---|---|---|
| 01 | `01-Main-Dashboard` | `Dark.png` (1672×941) | `Light-Supplementary.png` (1097×724) | Derive | — | Use `Dark.png` as canonical layout; derive Light mode from shared tokens rather than Light-Supplementary's alternate layout. |
| 02 | `02-Create-New-Project` | `Dark.png` (1084×724) | `Light.png` (1088×724) | Derive | — | Cropped from paired render; use one canonical layout. |
| 03 | `03-Projects-Workspace` | `Dark.png` (1487×1058) | `Light.png` (1487×1058) | Derive | — | Theme sample grids differ; standardize component structure. |
| 04 | `04-AI-Assistant` | `Dark.png` (1487×1058) | `Light.png` (1487×1058) | Derive | — | Preserve real permissions and credit cost disclosures. |
| 05 | `05-AI-Video-Studio` | `Dark.png` (1080×724) | `Light.png` (1092×724) | Derive | — | Cropped paired render; expose only real provider capabilities. |
| 06 | `06-Documentary-Studio` | `Dark.png` (1536×1024) | `Light.png` (1487×1058) | Derive | — | Keep chaptered production and source citation separation. |
| 07 | `07-Script-and-Story-Editor` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | — | Verify Telugu/Hindi/English Unicode font shaping. |
| 08 | `08-Storyboard-and-Blueprint-Editor` | `Dark.png` (1672×481) | `Light.png` (1672×460) | Derive | — | Cropped from stacked render (reduced height); reference only. |
| 09 | `09-Professional-Video-Timeline-Editor` | `Dark.png` (1671×941) | Derive | Derive | `Timeline-Rainforest-Dark.png` | Partial/unapproved; provide practical mobile editor layout. |
| 10 | `10-Image-Studio` | `Dark.png` (1672×941) | Derive | Derive | `Image-Editor-Dark.png` | Dark only; expose only verified model operations. |
| 11 | `11-Character-Studio` | `Dark.png` (1672×941) | Derive | Derive | — | Consistency scores are illustrative; require likeness consent. |
| 12 | `12-Thumbnail-Studio` | `Dark.png` (1672×941) | Derive | Derive | `Thumbnail-Documentary-Dark.png` | Label AI scores as estimates, never actual CTR. |
| 13 | `13-Carousel-and-Social-Post-Studio` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | — | Keep consistent editor & export controls across themes. |
| 14 | `14-Voiceover-and-Audio-Studio` | `Dark.png` (1672×941) | Derive | Derive | `Audio-Mixer-Dark.png` | Voice names/controls illustrative; disable unsupported controls. |
| 15 | `15-Subtitle-Studio` | `Dark.png` (1672×941) | Derive | Derive | `Caption-Editor-Dark.png` | Exclude decorative phone bezel; keep preview + word timing. |
| 16 | `16-Content-Research-and-SEO-Studio` | `Dark.png` (1672×941) | Derive | Derive | `Research-Overview-Dark.png` | Volumes/trends illustrative; display source dates & estimates badge. |
| 17 | `17-Media-Library` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | — | Use actual Supabase/IndexedDB asset metadata. |
| 18 | `18-Templates-and-Brand-Kits` | `Dark.png` (1276×462) | `Light.png` (1275×463) | Derive | — | Cropped composite; add subpages for brand voice/audience/defaults. |
| 19 | `19-Content-Series-and-Automation-Studio` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | `Virtual-Vault-Dark.png` | `Virtual-Vault-Dark.png` is mislabeled Screen 20 in image; belongs here. |
| 20 | `20-Generation-Queue-and-Export-Center` | `Dark.png` (1672×941) | Derive | Derive | `Export-History-Dark.png` | GPU/FlowRender numbers are mock; show truthful progress & supported exports. |
| 21 | `21-Approval-Center-and-Publishing-Studio` | `Dark.png` (1672×941) | Derive | Derive | `Publishing-Metadata-Dark.png`, `Review-Queue-Dark.png` | Disable Publish until exact-version approval passes server-side. |
| 22 | `22-Analytics` | `Dark.png` (1672×941) | `Light-Supplementary.png` (1672×941) | Derive | — | Light-Supplementary is mislabeled Screen 20; label sample metrics explicitly. |
| 23 | `23-AI-Agent-Control-Center` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | `Expanded-Agent-Directory-Light.png` | Distinguish planned vs. available agents; enforce least privilege. |
| 24 | `24-Pricing-Credits-Billing-and-Settings` | `Dark.png` (1536×1024) | `Light.png` (1536×1024) | Derive | — | NEVER copy screenshot prices/balances/discounts; preserve Razorpay & DB pricing. |
| 25 | `25-Admin-Dashboard` | `Dark.png` (1672×941) | `Light.png` (1672×941) | Derive | — | Separate server-authorized admin workspace; illustrative metrics only. |
