# CreatorFlowAI V2 — Generation Queue Architecture (Screen 20)

**Route:** `src/routes/_authenticated/queue.tsx` (`/queue`)  
**Engines:** `src/lib/production/job-queue.ts`, `src/lib/generation-jobs.functions.ts`, `src/lib/production/phase08-workspace-store.ts`

## Core Capabilities
1. **Truthful Progress States:** Displays measured progress percentages (`0–100`) only when available; external polling tasks carry `progressPercent: null` rendered explicitly as `Indeterminate (polling)` — zero fabricated ticks.
2. **Financial Safety:** Enforces `idempotencyKey` deduplication and `uncertainCompletion` guards (`auto-retry blocked` if external provider billing/completion is ambiguous; `Cancel` releases unconsumed reserved credits via `refund`).
3. **Supported Job Categories:** `text_generation`, `script_generation`, `image_generation`, `video_generation`, `voiceover_generation`, `video_rendering`, `thumbnail_export`, `carousel_export`, and `publishing`.
