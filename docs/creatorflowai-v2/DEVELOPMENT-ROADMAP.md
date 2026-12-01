# CreatorFlowAI V2 — Development Roadmap

## Roadmap Overview (Phases 00–10)

| Phase | Scope | Status | Gate / Review |
|---|---|---|---|
| **00** | Baseline audit, safe branch, module/reference map, risk register, implementation plan | **Complete** | Approved by owner |
| **01** | Shared design system (`#7C3AED` / `#A78BFA` / `#14B8A6`, Dark `#0B0D14` & Light `#F6F7FB`), theme switcher (`dark`/`light`/`system`), global navigation shell, common primitives, and **Screen 01 — Main Dashboard** | **Complete (Static Verified; Auth Browser Pending)** | Committed in `cf702c0` |
| **02** | Core Creator Workspace: **Screen 02** (`/create` — Create New Project with draft saving), **Screen 03** (`/projects` — Projects Workspace), **Screen 04** (`/assistant` — AI Assistant + `FlowWriter` mock engine) | **Complete (Static Verified; Auth Browser Pending)** | **Current milestone — Stop for owner review & optional live signed-in browser pass** |
| **03** | Production Foundation: Unified Engine Router (`providers/registry.server.ts` extension), durable job queue contracts, consolidated credit estimator, asset ownership/relationships, RLS hardening migration (with owner approval) | **Next Up** | Security & financial verification |
| **04** | AI Production Studios: Screens 05 (AI Video), 06 (Documentary), 07 (Script & Story), 08 (Storyboard), 10 (Image), 11 (Character) | Planned | Review after each screen |
| **05** | Professional Editing & Reusable Visual Master: Screens 09 (Timeline Editor), 12 (Thumbnail), 13 (Carousel/Social), 14 (Voiceover/Audio), 15 (Subtitle), FFmpeg composite render | Planned | FFprobe media validation |
| **06** | Native Production Engines: `FlowRender` (FFmpeg server pipeline), `FlowEditor`, `FlowAudio`, `FlowSubtitle`, `FlowVoice` (Indic Parler-TTS / regional), `FlowImage`, `FlowWriter`, `FlowCharacter`, `FlowMotion` | Planned | Benchmark & license verification |
| **07** | Content Management & Automation: Screens 16 (Research & SEO), 17 (Media Library), 18 (Templates & Brand Kits), 19 (Series & Virtual Vault), 23 (AI Agent Control Center) | Planned | Budget & permission verification |
| **08** | Queue, Approval, Publishing & Analytics: Screens 20 (Queue & Export), 21 (Approval & Publishing with server-side exact-version lock), 22 (Analytics) | Planned | Simulated publish E2E |
| **09** | Commercial & Admin Readiness: Screens 24 (Pricing/Credits/Billing/Settings), 25 (Admin Dashboard), server-side admin mutations, audit logs, recovery | Planned | Security & Razorpay verification |
| **10** | Full E2E suite (Scenarios A–H), performance pass, staging/rollback readiness | Planned | Final release approval |

---

## Completed Phase 02 Summary

### 1. Mock `FlowWriter` Engine Contract (`src/lib/engines/flow-writer.ts`)
- Defines `FLOW_WRITER_MODELS`, `FlowWriterLanguage` (`en` / `te` / `hi`), `ProductionPlan`, `ProductionPlanInput`, `generateMockProductionPlan`, and `generateMockScriptDraft`.
- Returns structured hooks, scene outlines, regional sample copy (`English`, `తెలుగు`, `हिन्दी`), compliance/safety notes, and honest estimate breakdown (`isMock: true`, `0` credits deducted).

### 2. Shared Project Workspace Service (`src/lib/project-workspace.ts`)
- Reads/writes `public.projects` via existing Supabase client without schema migrations (stores `folder`, `favorite`, `archived`, `production_mode`, `provider_mode`, `ai_model`, `narration_style`, `voice_language`, `draft_script`, `reference_images`, `production_plan` in `projects.metadata`).
- Provides `cf:local-projects` fallback via `local-store.ts` when unauthenticated/offline, clearly tagged (`is_mock_draft: true`).

### 3. Screen 02 — Create New Project (`src/routes/_authenticated/create.tsx`)
- Quick (Beginner) & Advanced creation mode toggle, 10 content types, project name, topic/idea, optional script textarea, reference image uploads (type & 5 MB / 6-file validation), audience, publishing platform, Telugu/Hindi/English language selector, duration & aspect ratio, visual & narration style, AI model selector, Native/Hybrid/Premium provider & Automatic/Manual production modes, live sticky credit estimate panel, `Save Draft (0 Credits)`, and `Create Project`.

### 4. Screen 03 — Projects Workspace (`src/routes/_authenticated/projects.index.tsx`)
- Preserves existing `PlanGate` (`/projects` mapped under `videos` in `src/lib/plan-access.ts`), Supabase projects, and `useProjectDelete` confirmation hook.
- Grid & List toggle, thumbnails, tabs (`All`, `Favorites`, `My Projects`, `Archived`), lifecycle status pills, Folders sidebar + custom folder creation, Brand selector (from `listBrandKitsFn`), Search & Sort, inline Rename, Duplicate, Favorite, Archive/Restore, Move Folder, and `Continue Editing` (`/projects/$id`).

### 5. Screen 04 — AI Assistant (`src/routes/_authenticated/assistant.tsx`)
- Persisted conversation history sidebar (`localStorage`), workspace tabs (`Chat`, `Production Plans`, `Content Ideas`, `History`, `Saved Prompts`), attachments, EN/TE/HI prompt templates, `FLOW_WRITER_MODELS` switcher, Project Context selector, Structured Production Plan card with Edit Plan, Regenerate, Retry/Error state handling, Approve & Save Draft (`0` credits), and `Create & Open Editor`.

### 6. Navigation & Dashboard Integration
- Wired `/projects` and `/assistant` into `src/components/app-shell.tsx` (desktop sidebar + mobile tab bar), `src/components/command-palette.tsx`, and `src/routes/_authenticated/dashboard.tsx` (`Total Projects`, `View All Projects`, AI Assistant quick launcher & prompt bar).

---

## Next Milestone: Phase 03 — Production Foundation
1. Extend `src/lib/providers/registry.server.ts` into a unified Engine Router covering `FlowWriter`, `FlowImage`, `FlowVoice`, `FlowMotion`, `FlowRender`, `FlowSubtitle`, and `FlowPublish` capability gates.
2. Consolidate server/client credit estimator & server guard (`credit-costs.ts`, `credits-guard.server.ts`) and eliminate remaining discrepancies documented in `BASELINE-AUDIT.md`.
3. Harden durable `generation_jobs` & asset ownership contracts.
4. Draft and request owner approval for RLS hardening migration (`profiles` / `subscriptions` policy tightening) and admin mutation server functions.
