# CreatorFlowAI V2 — 25-Module Functionality & Readiness Matrix

All 25 core routes audited against source files in `src/routes/_authenticated/`, server handlers, and V2 design references:

| # | Screen | Actual Route(s) | Auth & Plan Gate | Controls / Persistence / Error Handling | Responsive / Theme | Automated Test Status | Known Limitation / Launch Note |
|---|---|---|---|---|---|---|---|
| 01 | Main Dashboard | `/_authenticated/dashboard` | Auth required | Real Supabase projects + V2 overview cards | Light/Dark, Grid | Build verified | Live login gated |
| 02 | Create New Project | `/_authenticated/create` | Auth required | Saves project + mode/strategy selection | Light/Dark, Grid | Build + Router tested | Live DB save needs session |
| 03 | Projects Workspace | `/_authenticated/projects`, `/projects/$id` | Auth required | CRUD + Studio resumption links | Light/Dark, Responsive | Build verified | Live DB save needs session |
| 04 | AI Assistant | `/_authenticated/assistant` | Auth required | FlowWriter & DAG prompts (OpenRouter key) | Light/Dark, Responsive | Unit tested | Billable live AI awaits Cap Approval |
| 05 | AI Video Studio | `/_authenticated/videos` | Starter+/Creator (PlanGate) | Classic pipeline + V2 12-stage orchestrator | Light/Dark, Responsive | Build + E2E DAG tested | >10s FFmpeg render needs remote worker on Vercel |
| 06 | Documentary Studio | `/_authenticated/documentary` | Auth + tier | Research sources, chapters, selective updates | Light/Dark, Responsive | Phase 04 & 10 Scenario C | Live research citations await paid test |
| 07 | Script & Story Editor | `/_authenticated/script-editor` | Auth required | EN/TE/HI Unicode, versions, hash lock | Light/Dark, Responsive | Phase 04 & 10 tested | Human review needed for regional quality |
| 08 | Storyboard & Blueprint | `/_authenticated/storyboard` | Auth required | Selective scene regen, blueprint export | Light/Dark, Responsive | Phase 04 tested | Cloud image gen uses fal.ai key when approved |
| 09 | Timeline Editor | `/_authenticated/timeline`, `/studio/$rawId` | Creator+ | Add/split/trim/undo/redo + Raw Visual Master | Light/Dark (simplified mobile) | Phase 05, 08 & 10 FFprobe | Vercel prod export requires `RENDER_WORKER_URL` |
| 10 | Image Studio | `/_authenticated/images` | Auth required | `/api/generate-image` (hardened DEF-04) + 0-cr edits | Light/Dark, Responsive | Phase 04 & DEF-04 guard | fal.ai smoke test awaiting owner approval |
| 11 | Character Studio | `/_authenticated/characters` | Auth required | 9-view sheets, reference-delete protection | Light/Dark, Responsive | Phase 04 tested | Local ref persistence |
| 12 | Thumbnail Studio | `/_authenticated/thumbnails` | Starter+ (PlanGate) | Layer canvas, EN/TE/HI SVG/PNG/JPEG + heuristic label | Light/Dark, Responsive | Phase 05 & 10 Art 08/09 | Heuristic legibility only (not live CTR) |
| 13 | Carousel Studio | `/_authenticated/carousels`, `/create/carousel` | Auth required | Multi-slide SVG + jsPDF PDF + JSZip bundle | Light/Dark, Responsive | Phase 05 & 10 Art 10/11 | Export works 100% deterministically in browser |
| 14 | Voiceover & Audio Studio | `/_authenticated/audio-studio` | Auth required | EN/TE/HI catalog + synth PCM WAV + `/api/tts` | Light/Dark, Responsive | Phase 05 & 10 Art 07 WAV | Commercial Telugu/Hindi TTS awaits Smoke Test |
| 15 | Subtitle Studio | `/_authenticated/subtitles` | Auth required | EN/TE/HI SRT/VTT/ASS, overlap fix, burn-in | Light/Dark, Responsive | Phase 05 & 10 Art 04-06 | Auto audio STT disabled (`STT_PROVIDER` unset) |
| 16 | Content Research & SEO | `/_authenticated/research`, `/seo` | Starter+ | Vault brief + honest `unavailable` live metrics | Light/Dark, Responsive | Phase 07 Scenario A | Live volume requires YouTube API / paid provider |
| 17 | Media Library | `/_authenticated/library` | Auth required | DAM dedupe, quota bar, ref-protected delete | Light/Dark, Responsive | Phase 07 Scenario C | Private signed bucket in prod |
| 18 | Templates & Brand Kits | `/_authenticated/templates`, `/brand-kit` | Auth required | Non-mutating clone + EN/TE/HI voice defaults | Light/Dark, Responsive | Phase 07 Scenario D | Preserved & verified |
| 19 | Series & Automation | `/_authenticated/series` | Auth required | Virtual Vault + 10 Workflows + `Asia/Kolkata` + budget cap | Light/Dark, Responsive | Phase 07 & 10 Scenario F | Cron webhooks timing-hardened (`DEF-02`) |
| 20 | Queue & Export Center | `/_authenticated/queue` | Auth required | Durable states, FFprobe-verified downloads, zip notice | Light/Dark, Responsive | Phase 08 & 10 Scenario G | Auth download gate verified |
| 21 | Approval & Publishing | `/_authenticated/approvals`, `/calendar`, `/connections` | `creator` tier | Exact-version hash lock, mock accounts, 6-platform matrix | Light/Dark, Responsive | Phase 08 & 10 Scenario H | **Mock-only** until Meta/YouTube App Reviews |
| 22 | Analytics Dashboard | `/_authenticated/analytics` | `pro` tier | Sample fixture banner, zero-baseline safe delta | Light/Dark, Responsive | Phase 08 Scenario E | **Sample/Internal only** until live OAuth tokens |
| 23 | AI Agent Control Center | `/_authenticated/agents` | `pro` tier | 25 agents (`A01-A25`), least privilege | Light/Dark, Responsive | Phase 07 Security test | Runs within local/server agent guardrails |
| 24 | Billing & Settings | `/_authenticated/billing`, `/invoices`, `/settings` | Auth required | Available/Reserved/Spendable wallet, GST receipts, AI caps | Light/Dark, Responsive | Phase 09 Scenarios A-C | Razorpay Test Checkout awaits staging verification |
| 25 | Separate Admin Portal | `/_authenticated/admin` (+ 11 `/admin/*` subroutes) | `isAdmin` + server RPC | FinOps, Read-Only Simulator, Draft Proposals, Breaker, 5 Roles | Light/Dark, Responsive | Phase 09 & 10 DEF-01 | Browser-direct writes moved to `admin-actions.functions.ts` |
