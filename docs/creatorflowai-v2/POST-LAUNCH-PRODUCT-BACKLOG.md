# CreatorFlowAI V2 — Post-Launch Product & Engineering Backlog

*(Items intentionally deferred after Phase 18's final planned development boundary — none executed or auto-started cleanly inside Phase 18.)*

1. **Stage 2 Containerized Render Worker Deploy:** Containerize [`flow-render.server.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/flow-render.server.ts) + `ffmpeg-static` onto an isolated Hetzner / Google Cloud Run container behind `RENDER_WORKER_URL`.
2. **Supabase Schema Promotion (`000100..000900`):** Apply Phases 03–18 additive migrations to staging then production after `pg_dump` + 2-user RLS verification.
3. **Controlled Live API Micro-Benchmark (`prop_live_bmk_2026_12_rev2`):** Optional owner-approved `<= $0.25` live OpenRouter / fal.ai test after rotating valid `FAL_KEY` and selecting live Gemini model slug.
4. **Live YouTube & Meta OAuth App Reviews (`Phase 15`):** Submit Google/Meta app verification credentials once commercial domain & privacy policy approvals finalize.
5. **Cloudflare R2 + Byte-Range Media CDN (`Stage 4`):** Activate when monthly MP4 egress crosses `500 GB`.
6. **Legacy Lint Cleanup (`admin.index.tsx`):** Replace remaining `6` legacy `any` annotations in `src/routes/_authenticated/admin.index.tsx` lines `42..234`.
7. **Self-Hosted GPU Inference Cluster (`Stage 6`):** Evaluate `FlowImage` / `FlowVoice` GPU nodes only after reaching sustained break-even paid subscriber volume (`>= 3,000` active subs).
