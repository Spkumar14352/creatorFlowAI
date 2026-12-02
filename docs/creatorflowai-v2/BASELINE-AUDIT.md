# CreatorFlowAI V2 — Baseline Audit (Phase 00)

**Audit Date:** 2026-12-01  
**Branch:** `feature/creatorflowai-v2` (branched from `main` at `a6d8969 initial`)  
**Remote:** `https://github.com/Spkumar14352/creatorFlowAI.git`

## 1. Repository & Runtime Baseline

| Item | Observed Value |
|---|---|
| Application root | `d:\Work\Non-Project\APP\creatorFlowAI` |
| Framework | TanStack Start (`~1.168.61`), TanStack Router (`^1.170.16`), TanStack Query (`^5.101.1`) |
| UI & Styling | React `^19.2.0`, Tailwind CSS `^4.2.1`, Radix UI, Lucide `^0.575.0`, `sonner` |
| Language & Build | TypeScript `^5.8.3`, Vite `^8.0.16`, Nitro `3.0.260603-beta`, `@lovable.dev/vite-tanstack-config` |
| Backend / DB | Supabase (`@supabase/supabase-js ^2.110.0`, 62 SQL migrations in `supabase/migrations/`) |
| Media / Export | `ffmpeg-static ^5.3.0`, `webm-duration-fix`, `html-to-image`, `jspdf`, `jszip`, `recharts` |
| Node / npm | Node `v22.14.0`, npm `11.12.0` |
| Lockfiles | `package-lock.json`, `bun.lock` (`node_modules/` already installed) |
| Auxiliary subprojects | `hq/` (owner metrics dashboard for `hq.prodxstore.com`), `remotion-demo/` (standalone Bun/Remotion promo demo) |
| Working tree additions | `MASTER-PROMPT.md`, `design-references/` (untracked, preserved) |

## 2. Baseline Verification Commands

| Check | Command | Exit Code | Outcome & Notes |
|---|---|---|---|
| TypeScript type-check | `.\node_modules\.bin\tsc.cmd --noEmit` | `0` | **PASS** — zero type errors. |
| Production build | `.\node_modules\.bin\vite.cmd build` | `0` | **PASS** — Nitro client + server bundle built in `8.09s`. Note deprecation warnings for `createServerFn().inputValidator()` and `vite-tsconfig-paths`. |
| ESLint (default) | `.\node_modules\.bin\eslint.cmd .` | Cancelled / failing | Flooded by Windows CRLF (`Delete ␍`) `prettier/prettier` errors across repo and auxiliary `hq/`/`remotion-demo/` directories. |
| ESLint (code rules on `src`) | `.\node_modules\.bin\eslint.cmd src --rule "prettier/prettier: off"` | `1` | **FAIL (pre-existing)** — 81 problems (41 errors, 40 warnings): `@typescript-eslint/no-explicit-any`, `react-hooks/rules-of-hooks` in `billing.tsx:26`, `calendar.tsx:42`, `repurpose-picker.tsx:60`, `no-misleading-character-class`, `no-control-regex`, `react-refresh/only-export-components`. |
| Automated tests | N/A (`package.json` has no `test` script) | Missing | Only `tests/e2e/carousel-flow.py` exists (requires live dev server + `LOVABLE_BROWSER_SUPABASE_*` env vars). |

## 3. Existing Native Media, Rendering & Provider Inventory

- **Text AI (`src/lib/ai-provider.ts`, `src/lib/ai-gateway.server.ts`)**: Routes chat completions via `OPENROUTER_API_KEY` (with `LOVABLE_API_KEY` fallback on Lovable). Maps `openai/gpt-5.5` → `google/gemini-2.5-flash` via `DEFAULT_MODEL_MAP` / `AI_MODEL_MAP`.
- **Image, Video Clip & Voiceover (`src/routes/api/generate-image.ts`, `generate-video-clip.ts`, `tts.ts`, `src/lib/fal.server.ts`)**: Calls fal.ai (`flux/schnell`, `nano-banana`, `nano-banana/edit`, `flux-pro/kontext`, `minimax/h3-max-turbo`, `kling-video/v2.5-turbo/pro`, `elevenlabs/tts/turbo-v2.5`, `elevenlabs/tts/eleven-v3`). All routes authenticate via `getUserIdFromRequest(request)` and reserve/refund credits server-side.
- **Provider Capability Registry (`src/lib/providers/registry.server.ts`)**: Declares 8 capabilities (`image_generation`, `image_editing`, `background_removal`, `generative_fill`, `seo_writing`, `voiceover_generation` = `production: true`; `video_generation` and `transcription` = `production: false`).
- **Browser Canvas Renderer & Timeline (`src/lib/video-renderer.ts`, `src/lib/render-timeline.ts`)**: Client-side Canvas + `MediaRecorder` WebM/MP4 renderer with Worker frame ticker, camera motions, transitions, and `computeRenderTimeline` / `fitNarrationToSlots`.
- **Server FFmpeg Transcoding (`src/lib/transcode.server.ts`, `src/routes/api/transcode-video.ts`)**: Safe `spawn(bin, args)` invocation (no shell interpolation) converting private `renders` bucket WebM uploads to 1080p H.264/AAC MP4 with `+faststart`.
- **Reusable Visual Master / Post-Gen Studio (`src/routes/_authenticated/studio.$rawId.tsx`, `src/lib/post-gen.functions.ts`)**: Persists `raw_video_outputs`, `narration_versions`, `subtitle_versions`, and `final_video_exports` in Supabase.
- **Job Tracking (`src/lib/generation-jobs.functions.ts`)**: Server-side `generation_jobs` table with idempotency keys and `credit_ledger` linkage.

## 4. Security, RLS & Financial Integrity Findings

### Positive Controls Preserved
- Server functions (`createServerFn`) enforce session authentication via `requireSupabaseAuth` (`supabase.auth.getClaims(token)`).
- Raw `/api/*` routes verify Bearer JWT via `getUserIdFromRequest` (`src/lib/route-auth.server.ts`).
- Credit deduction uses atomic Postgres RPCs (`reserve_credits`, `finalize_credits`, `refund_credits_by_ledger`) with `FOR UPDATE` locking and `idempotency_key`.
- Razorpay webhook (`src/routes/api/public/webhooks/razorpay.ts`) verifies `x-razorpay-signature` with `crypto.timingSafeEqual`, checks `status === 'pending'` atomically, and enforces unique `razorpay_payment_id` idempotency.
- OAuth secrets & Razorpay DB credentials use AES-256-GCM encryption (`src/lib/oauth-crypto.server.ts`).
- FFmpeg is invoked via argument arrays (`spawn`), not shell strings.

### Findings & Gaps Requiring Remediation (Separate Owner Approval for Migrations/Auth Changes)
1. **HIGH — Overly permissive `profiles` UPDATE RLS (`supabase/migrations/20260705014138_*.sql:19`)**: `"Users update own profile"` allows `UPDATE` for `auth.uid() = id` without a `BEFORE UPDATE` trigger or column restriction protecting `user_credits`, `lifetime_credits`, `is_admin`, and `role`.
2. **HIGH — Overly permissive `subscriptions` INSERT/UPDATE RLS (`supabase/migrations/20260705192402_*.sql:115-119`)**: `"Users insert own subscription"` and `"Users update own subscription"` allow authenticated users to modify their own `subscriptions` row (`plan_name`, `monthly_credit_limit`, `unlimited_usage`, `status`) directly via PostgREST.
3. **MEDIUM — Direct client-side admin DB mutations (`src/routes/_authenticated/admin.index.tsx:55-74`, `admin.plan-access.tsx:49-51`)**: Admin panel mutates `profiles`, `user_roles`, `subscriptions`, and `app_settings` directly from the browser client without server-side audit logging.
4. **MEDIUM — Hardcoded client `ADMIN_EMAIL` (`src/lib/access.ts:8`)**: `ADMIN_EMAIL` is exposed in client bundle and OR'd into client `isAdmin` state (server-side checks `has_role`/`is_admin` RPCs).
5. **MEDIUM — Direct user UPDATE policy on `generation_jobs` (`supabase/migrations/20260717191542_*.sql:55`)**: `jobs_owner_update` allows client-side updates to job status/progress/payloads.
6. **MEDIUM — Missing SSRF guard on URL fetch (`src/lib/social-publish.server.ts:89,99`)**: `resolveMedia` and `fetchBytes` fetch remote media URLs without blocking loopback/private/link-local IP ranges.

## 5. Pricing & Credit Estimator Discrepancies (No Commercial Logic Modified)

1. `src/lib/credit-estimator.ts:74` estimates `agent_campaign` as `3` credits, whereas `src/lib/credits-guard.server.ts:32` charges `2` credits.
2. `src/lib/credit-costs.ts:39` inline comment states `HD/edits: 6`, whereas `credit-costs.ts:19`, `credit-estimator.ts:51`, and `credits-guard.server.ts:84` use `8` credits.
3. `src/lib/credit-estimator.ts:67-70` estimates `video_short`/`video_long` with flat `1 + 3*scenes`, diverging from `estimateProjectCredits()` in `credit-costs.ts:75` which accounts for 2× pricing on Telugu/Kannada/Malayalam/Bengali/Gujarati voiceovers.
4. `src/lib/constants.ts:179,195,214` fallback `PLANS` lists a `team` plan (contrary to `CLAUDE.md` "(no Team plan)") and states `"All content types"` on Starter / `"Videos"` on Starter Lifetime, while `src/lib/plan-access.ts:106-146` gates `/videos`, `/create`, `/promo-videos`, `/strategy`, and `/connections` to `creator`. (`pricing.functions.ts:34-39` already patches `free` plan copy.)

## 6. Design System Gap Summary

- Current `src/styles.css` defines only dark mode (`#0B0B12` background, `#14141D` card, `#F97316` orange primary, `#EC4899` pink accent) and `src/routes/__root.tsx:92` hardcodes `<html lang="en" className="dark">`.
- No light theme tokens, no dark/light/system theme toggle or persistence exist yet.
- V2 target tokens (`#7C3AED` primary, `#A78BFA` accent, `#14B8A6` secondary, dark `#0B0D14`/`#141824`, light `#F6F7FB`/`#FFFFFF`) are defined in `MASTER-PROMPT.md` Section 6 and reflected in `design-references/01-Main-Dashboard/`.
