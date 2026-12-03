# CreatorFlowAI V2 — Export Center Architecture (Screen 20)

**Engine:** `src/lib/production/export-center.ts`  
**UI Surface:** `Export Center` & `Ready-to-Publish Packages` tabs in `src/routes/_authenticated/queue.tsx`

## Export Guarantees
1. **Verified Formats Only:** `mp4`, `png`, `jpeg`, `wav`, `mp3`, `pdf`, `srt`, `vtt`, `ass`, `json` (`VERIFIED_EXPORT_FORMATS`).
2. **Stream & Storage Security:** `validateExportCandidate` rejects zero-byte exports, invalid/missing video dimensions or duration, FFprobe stream failures, and expiring signed URLs (`?token=`). Downloads check ownership (`requestAuthorizedDownload`).
3. **Ready-to-Publish Content Packages:** `buildPublishPackageManifest` bundles verified video, thumbnail, subtitle, and reused `PublishKit` metadata without duplicating SEO services. Packages exceeding 100 MB flag `requiresBackgroundWorkerZip: true` for off-Vercel worker ZIP streaming.
4. **Verified Local Sample Artifact:** `d:\Work\Non-Project\APP\creatorFlowAI\.local-artifacts\phase08\phase08-ep01-export.mp4` (`53,114` B, `1280×720`, `h264/aac`, `2s` rendered & probed via `FlowRender`).
