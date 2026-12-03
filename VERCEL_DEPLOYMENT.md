# Vercel & Independent Local Deployment Guide — CreatorFlow AI

This project is a TanStack Start application backed by **Supabase** (`xjqbhktzhhivbpgnqwgm`) and compatible with **standalone local Node/Vite development** and **Vercel** hosting (without requiring Lovable Cloud).

---

## 1. Local Development Environment Files

Vite and `vite.config.ts` load environment variables in precedence order:
1. Shell environment variables
2. `.env.local` (**gitignored — put all server secrets here, never in `.env`**)
3. `.env` (**gitignored locally; keep only `.env.example` tracked with placeholders**)

See [`.env.example`](./.env.example) for the complete safe template.

---

## 2. Environment Variables (Vercel → Project → Settings → Environment Variables)

Configure separately for **Production**, **Preview**, and **Development** as needed:

### Client-side (safe to expose; `VITE_*` are inlined at build time)

| Name | Notes / Example Placeholder |
| ---- | --------------------------- |
| `VITE_SUPABASE_URL` | `https://xjqbhktzhhivbpgnqwgm.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase Dashboard → Project Settings → API → Publishable / `anon` key |
| `VITE_SUPABASE_PROJECT_ID` | `xjqbhktzhhivbpgnqwgm` |

### Server-side (server functions / API routes only — NEVER prefix with `VITE_`)

| Name | Where to Obtain / Notes |
| ---- | ----------------------- |
| `SUPABASE_URL` | Same as `VITE_SUPABASE_URL` |
| `SUPABASE_PUBLISHABLE_KEY` | Same as `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Required for server credit RPCs (`reserve_credits`, `finalize_credits`), webhooks, and cron hooks.** Obtain from Supabase Dashboard → Project Settings → API → Legacy `service_role` secret. **Server-only.** |
| `SUPABASE_SECRET_KEY` | *Optional fallback (`sb_secret_*`).* `client.server.ts` supports it as a fallback, though `SUPABASE_SERVICE_ROLE_KEY` remains recommended for full compatibility until all consumers/Edge Functions are verified against `sb_secret_*`. |
| `OPENROUTER_API_KEY` | **Required for text AI** (Publish Kit, captions, scripts, SEO, research, strategy). Obtain from `openrouter.ai`. |
| `FAL_KEY` | **Required for external cloud image/voice/Model Studio**. Obtain from `fal.ai`. |
| `RAZORPAY_KEY_ID` | Razorpay Dashboard → API Keys |
| `RAZORPAY_KEY_SECRET` | Razorpay Dashboard → API Keys (**Server-only**) |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay Dashboard → Webhooks (**Server-only**) |
| `PIXABAY_API_KEY` | Optional — free stock media in Library / Image Studio |
| `AI_MODEL_MAP` | Optional JSON override map (e.g. `{"openai/gpt-5.5":"google/gemini-2.5-flash"}`) |
| `USE_MOCK_AI` | Optional `"true"` in **local non-production dev only** to preview Publish Kit without paid AI spend (`INR 0`) |
| `NATIVE_AI_WORKER_URL` | **Deferred — Future Native Infrastructure.** Do NOT point Vercel production to `localhost` or home PC inference ports. |
| `RENDER_WORKER_URL` / `RENDER_WORKER_TOKEN` | **Production-Only Render Worker.** Offload heavy >10s FFmpeg renders (`FlowRender` / `/api/transcode-video`) and >100 MB bulk export ZIPs (`export-center.ts`) outside Vercel serverless timeouts. |
| `GEMINI_API_KEY` / `STT_PROVIDER` | **Not Configured.** Gemini currently routes via OpenRouter (`google/gemini-2.5-flash`); automated audio STT requires future provider wiring. |
| `LOVABLE_API_KEY` | Legacy optional fallback only when hosted on Lovable. **Not needed** locally or on Vercel. |

After adding or modifying variables on Vercel, **redeploy** so SSR bundles and build-time `VITE_*` values update cleanly.

---

## 3. Standalone Google OAuth (Required on Vercel & Localhost)

Direct Supabase OAuth (`supabase.auth.signInWithOAuth({ provider: "google" })`) is active in `src/routes/auth.tsx` and does not require Lovable's managed auth bridge.

### 3a. Google Cloud Console → APIs & Services → Credentials
Create an **OAuth 2.0 Client ID** (Web application):
- **Authorized JavaScript origins**:
  - `https://<your-vercel-domain>`
  - `http://localhost:8080`
  - `http://localhost:8081`
- **Authorized redirect URIs**:
  - `https://xjqbhktzhhivbpgnqwgm.supabase.co/auth/v1/callback`

### 3b. Supabase Dashboard → Authentication
1. **Sign In / Providers → Google**: enable Google and paste Client ID & Client Secret directly in your Supabase Dashboard.
2. **URL Configuration → Site URL**: `https://<your-vercel-domain>` (or `http://localhost:8080` / `http://localhost:8081` during local OAuth testing).
3. **Additional Redirect URLs**:
   ```
   https://<your-vercel-domain>
   https://<your-vercel-domain>/dashboard
   https://<your-vercel-domain>/auth/callback
   https://*.vercel.app
   http://localhost:8080
   http://localhost:8080/dashboard
   http://localhost:8081
   http://localhost:8081/dashboard
   ```

---

## 4. Remaining Lovable Scaffold Dependencies & Migration Plan

The app runs independently on localhost & Vercel today; these lightweight build/legacy items remain isolated for clean removal in a future dedicated infrastructure cleanup if desired:
1. `@lovable.dev/vite-tanstack-config` in `vite.config.ts` — bundles standard `@tanstack/react-start/plugin/vite`, `nitro/vite`, Tailwind, and `tsconfigPaths`; can be replaced directly with those standard plugins when migrating off the Lovable Vite wrapper (set Nitro `preset: "vercel"` when targeting Vercel Serverless/Edge directly if auto-detection isn't used).
2. `src/integrations/lovable/index.ts` & `@lovable.dev/cloud-auth-js` — only referenced by commented/unused `handleLovable` helper in `src/routes/auth.tsx`; direct Google + Email Supabase auth works natively without it.
3. `src/lib/lovable-error-reporting.ts` — safe client no-op unless `window.__lovableEvents` is injected by Lovable preview hosting.
4. Legacy fallback string `"lovable-gateway"` in job telemetry provider labels (routing itself uses `OPENROUTER_API_KEY` first).

---

## 5. Phase 09 Commercial & Admin Guardrails (Vercel Production Checklist)
1. **Razorpay Server Verification:** Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` strictly in Vercel Server Environment Variables (never `VITE_*`). Client-submitted INR paise totals are always rejected against server catalog quotes (`buildAuthorizedRazorpayOrderQuote`), and duplicate browser + webhook confirmations share an idempotency order lock.
2. **Database Hardening:** Apply `supabase/migrations/20261202000400_phase09_commercial_admin.sql` to staging/production Supabase only after owner review to activate `pricing_plan_proposals`, `provider_spending_limits`, `usage_metering_records`, and the append-only `admin_audit_logs` trigger (`prevent_audit_mutation`).
3. **Spending Circuit Breaker:** Monitor Screen 25 (`/admin`) FinOps Unit Economics & Spending Ceilings (`$0.50/gen`, `$25/day`, `$250/mo` defaults) before enabling open user onboarding.

---

## 6. Phase 10 Vercel Deployment Runbook (Local CLI Without Requiring GitHub Push)
1. Install / authenticate Vercel CLI locally (`npx vercel login`) and link your local project folder (`npx vercel link`) — **GitHub push is NOT required**.
2. Configure environment variables separately per **Preview** and **Production** in Vercel -> Project Settings -> Environment Variables (see [`docs/creatorflowai-v2/ENVIRONMENT-VARIABLE-REGISTER.md`](./docs/creatorflowai-v2/ENVIRONMENT-VARIABLE-REGISTER.md)):
   - Verify `PUBLISH_CRON_SECRET` (`>= 16` chars), `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `FAL_KEY`, and `RAZORPAY_*` are strictly Server-Only (never `VITE_`).
   - Provision external [`RENDER_WORKER_DEPLOYMENT_PLAN.md`](./docs/creatorflowai-v2/RENDER-WORKER-DEPLOYMENT-PLAN.md) before setting `RENDER_WORKER_URL` & `RENDER_WORKER_TOKEN` in Production.
3. Build locally (`npm run build`) -> verifies Nitro `.output/` (`5.04s`) before preview deploy (`npx vercel` for preview, `npx vercel --prod` ONLY after passing all Launch Gates in `LAUNCH-GATE-STATUS.md`).
4. Note Vercel Serverless Constraints: Free/Hobby plans cap function duration more tightly than Pro; full multi-scene H.264 MP4 composition MUST run on an off-serverless `RENDER_WORKER_URL` container regardless of Vercel tier.
5. **Phase 11 Auth Redirect Allowlist (Supabase Dashboard -> Authentication -> URL Configuration):** Ensure Redirect URLs include both `<preview-url>/auth-callback`, `<preview-url>/reset-password`, `<prod-url>/auth-callback`, and `<prod-url>/reset-password` (matching `localhost:8081` dev routes). Configure custom domain SMTP before opening public registrations.

---

## 7. Phase 12 Stage 12A/12B Updates (`DEF-11`, `.vercelignore` & Stop Boundary)

1. **`DEF-11` SSR Public Env Fallback:** `listPricingPlans` (`src/lib/pricing.functions.ts`), `requireSupabaseAuth` (`src/integrations/supabase/auth-middleware.ts`), `getUserIdFromRequest` (`src/lib/route-auth.server.ts`), and `createSupabaseAdminClient` URL (`src/integrations/supabase/client.server.ts`) fall back cleanly to `import.meta.env.VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` if server `process.env` mirrors are missing during Vercel SSR, while `SUPABASE_SERVICE_ROLE_KEY` remains strictly `process.env`-only.
2. **Upload Hygiene (`.vercelignore`):** Excludes `.env.local`, `.env.*.local`, `.local-artifacts/`, `design-references/`, `docs/`, `tests/`, `scripts/`, `*.bak`, and `*.log` from Vercel deployments.
3. **Current Workspace CLI Status:** `vercel` CLI is not installed globally and `.vercel/project.json` is not yet linked locally. Run `npx vercel login` and `npx vercel link` and configure Vercel Environment Variables (`docs/creatorflowai-v2/PRODUCTION-ENVIRONMENT-CHECKLIST.md`) only after owner approval for Stage 12C.
