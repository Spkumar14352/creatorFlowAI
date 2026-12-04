# CreatorFlowAI V2 — Media Storage Lifecycle & Safe Cleanup Policy

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`STORAGE_LIFECYCLE_POLICIES`, `evaluateStorageLifecycleDryRun`, `MEDIA_DELIVERY_MATRIX`)

## 1. Zero-Loss Asset Classification Policy

| Asset Class | Auto-Delete Permitted? | Retention Window | Deduplication Strategy |
|---|---|---|---|
| `customer_upload` | **NO (Protected Forever)** | Indefinite while active | Org/user SHA-256 content hash |
| `project_input` | **NO (Protected Forever)** | Indefinite while active | Content SHA-256 hash |
| `final_output` | **NO (Protected Forever)** | Indefinite while active | Shared `visual-master.mp4` reuse across EN/TE/HI dubs |
| `subtitle_track` | **NO (Protected Forever)** | Indefinite while active | Lightweight UTF-8 SRT/VTT JSON |
| `thumbnail_preview` | Unreferenced drafts only | `180 days` | Normalized master image hash |
| `intermediate_render` | Dry-run flag only if unpinned & unreferenced | `7 days` | Reusable scene visual master hash |
| `system_log` | Operational logs only (ledger never purged) | `90 days` | Structured JSON compaction |
| `failed_temp` | Dry-run flag only if orphaned | `2 days` | None |

## 2. Delivery Progression
- **Current Launch Tier (`0–500` Users):** Signed Supabase Storage URLs with immutable content-hash caching headers (`$0` added CDN spend).
- **Deferred Growth Tier (`1,000+` Users / `>500 GB` Egress):** Cloudflare R2 zero-egress bucket + HTTP byte-range MP4 CDN streaming (requires explicit owner approval).
