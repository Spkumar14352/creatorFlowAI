# CreatorFlowAI V2 — Media Asset & Non-Destructive Image Architecture

**Core Modules:** [`src/lib/production/media-assets.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/media-assets.ts), [`src/lib/production/local-image-ops.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/local-image-ops.ts), [`src/components/studios/image-studio-v2.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/studios/image-studio-v2.tsx)

## 1. Zero-Credit Local Edits vs. Paid AI Operations
- **Deterministic Local Edits (`0 Credits`):** `crop_square`, `crop_16_9`, `resize_half`, `rotate_90`, `flip_h`, `flip_v`, `brightness_boost` execute in-browser via Canvas 2D (`runLocalDeterministicImageEdit`), creating derived `StudioImageVersion` records (`parentId` linked) while keeping original source assets immutable.
- **AI Operations (`Live API`):** Generation, background removal, inpainting, outpainting, and upscaling route to preserved server `/api/generate-image` (`nano-banana` / `flux`) only when authorized.
- **Stock & Library Preservation:** Pixabay Free Stock (`StockMediaPicker` / `MediaPicker`, `0 Credits`) and existing Supabase account image projects remain integrated in [`src/routes/_authenticated/images.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/images.tsx).

## 2. Ownership, Lineage & SSRF Protection
- Rejects expiring `?token=` storage URLs and 0-byte or unsupported MIME candidates.
- Blocks SSRF private/loopback/metadata hosts via `assertSafeExternalMediaUrl`.
- Preserves referenced master & character assets via `canDeleteAsset` and `canDeleteStudioCharacter`.
- **Phase 05 Rendering & Graphics:** `FlowRender` (`flow-render.server.ts`), `FlowAudio` (`flow-audio.server.ts`), and shared graphics (`flow-graphics.ts`) validate every generated MP4/WAV/MP3 via FFprobe & byte-header checks (`validateMediaAssetCandidate`) and preserve reusable visual masters across localized EN/TE/HI exports.
- **Phase 07 Media Library DAM (`media-library-manager.ts` & `/library`):** Extends reference-protected deletion across series episodes, brand kits, and studio templates; adds content-hash duplicate detection, storage quota telemetry, grid/list views, and an Asset Details inspector drawer.
