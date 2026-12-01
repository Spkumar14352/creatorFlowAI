# CreatorFlowAI V2 — Development Roadmap & Phase 01 Plan

## Roadmap Overview (Phases 00–10)

| Phase | Scope | Gate / Review |
|---|---|---|
| **00** | Baseline audit, safe branch, module/reference map, risk register, implementation plan | **Current milestone — Stop for owner review** |
| **01** | Shared design system (`#7C3AED` / `#A78BFA` / `#14B8A6`, Dark `#0B0D14` & Light `#F6F7FB`), theme switcher (`dark`/`light`/`system`), global navigation shell, common primitives, and **Screen 01 — Main Dashboard** | **Next approved milestone — Stop for owner review with 1440×900 & 390×844 screenshots** |
| **02** | Core Workspace: Screens 02 (Create New Project with draft saving), 03 (Projects Workspace), 04 (AI Assistant) | Review after each screen |
| **03** | Production Foundation: Unified Engine Router (`providers/registry.server.ts` extension), durable queue contracts, consolidated estimator, asset ownership/relationships, RLS hardening migration (with owner approval) | Security & financial verification |
| **04** | AI Production Studios: Screens 05 (AI Video), 06 (Documentary), 07 (Script & Story), 08 (Storyboard), 10 (Image), 11 (Character) | Review after each screen |
| **05** | Professional Editing & Reusable Visual Master: Screens 09 (Timeline Editor), 12 (Thumbnail), 13 (Carousel/Social), 14 (Voiceover/Audio), 15 (Subtitle), FFmpeg composite render | FFprobe media validation |
| **06** | Native Production Engines: `FlowRender` (FFmpeg server pipeline), `FlowEditor`, `FlowAudio`, `FlowSubtitle`, `FlowVoice` (Indic Parler-TTS / regional), `FlowImage`, `FlowWriter`, `FlowCharacter`, `FlowMotion` | Benchmark & license verification |
| **07** | Content Management & Automation: Screens 16 (Research & SEO), 17 (Media Library), 18 (Templates & Brand Kits), 19 (Series & Virtual Vault), 23 (AI Agent Control Center) | Budget & permission verification |
| **08** | Queue, Approval, Publishing & Analytics: Screens 20 (Queue & Export), 21 (Approval & Publishing with server-side exact-version lock), 22 (Analytics) | Simulated publish E2E |
| **09** | Commercial & Admin Readiness: Screens 24 (Pricing/Credits/Billing/Settings), 25 (Admin Dashboard), server-side admin mutations, audit logs, recovery | Security & Razorpay verification |
| **10** | Full E2E suite (Scenarios A–H), performance pass, staging/rollback readiness | Final release approval |

---

## Detailed Plan for Next Milestone: Phase 01 + Screen 01 (Main Dashboard)

### 1. Shared Design System & Theme Architecture (`src/styles.css`, `src/lib/theme.tsx`, `src/routes/__root.tsx`)
- Replace hardcoded dark-only palette with V2 semantic tokens supporting `.dark` and `.light` (plus `system` preference persisted in `localStorage` under `cf:theme`, defaulting to `dark`, with early inline script or root effect to avoid flash).
- **Dark tokens:** `--background: #0B0D14`, `--surface / --card: #141824`, `--surface-raised: #1B2132`, `--foreground: #F8FAFC`, `--muted-foreground: #94A3B8`, `--border: #242B3D`.
- **Light tokens:** `--background: #F6F7FB`, `--surface / --card: #FFFFFF`, `--surface-raised: #EEF1F6`, `--foreground: #111827`, `--muted-foreground: #64748B`, `--border: #E2E8F0`.
- **Brand & Semantic tokens:** `--primary: #7C3AED`, `--accent-brand: #A78BFA`, `--secondary-brand: #14B8A6`, `--success: #22C55E`, `--warning: #F59E0B`, `--destructive: #EF4444`.
- Preserve legacy CSS utility names (`.glass`, `.gradient-primary`, `.gradient-text`, `.input-base`) mapped cleanly to the new tokens so all existing routes continue working across both themes without regressions.

### 2. Shared UI Primitives (`src/components/ui/*`, `src/components/studio/*`)
- Add/standardize reusable building blocks with proper accessibility, keyboard focus states, and dark/light contrast:
  - Theme toggle (`ThemeSwitcher`), status pills, KPI stat cards, skeleton loaders, empty/error/retry panels, section headers.
  - Ensure all existing Radix components (`dialog`, `dropdown-menu`, `tabs`, `tooltip`, `progress`, `badge`) adapt cleanly to both themes.

### 3. Global Navigation & Application Shell (`src/components/app-shell.tsx`)
- Refactor sidebar into V2 collapsible groups matching `MASTER-PROMPT.md` Section 6 and `01-Main-Dashboard/Dark.png` while **preserving every existing route, `PlanGate`, `HIDDEN_PATHS`, `BrandLogo`, and module counts**:
  - **Workspace:** Dashboard (`/dashboard`), Projects (`/videos`), AI Assistant (honest unavailable/soon or linked cleanly to `/strategy` until Screen 04).
  - **Create:** Video Studio (`/videos`), Documentary (`/create?type=documentary`), AI Studio (`/create`), Model Studio (`/model-studio`), Business Promo (`/promo-videos`), Ad Creatives (`/ad-creatives`), Image Studio (`/images`), Thumbnail Studio (`/thumbnails`), Carousel Studio (`/carousels`), Captions & SEO (`/captions`, `/seo`), LinkedIn (`/linkedin-posts`), Repurpose (`/repurpose`).
  - **Content Management:** Media Library (`/library`), Templates (`/templates`), Brand Kits (`/brand-kit`), Content Series (`/series` — marked Soon).
  - **Growth:** Research & SEO (`/research`), Content Calendar (`/calendar`), Analytics (`/analytics`), Connections (`/connections` when enabled).
  - **Automation:** AI Tools (`/tools` — marked Soon).
  - **Account (bottom):** Pricing (`/pricing`), Billing & Credits (`/billing`), Invoices (`/invoices`), Settings (`/settings`), Contact (`/contact`).
  - **Administration (admin-only collapsible group):** All existing `/admin/*` routes.
- **Top Header Bar:** Global Search / `Ctrl+K` Command Palette trigger, `+ Create New Project` CTA (`openCreateMenu` or `/create`), Notifications bell, Theme toggle (Dark / Light / System), Credits chip (preserving `CreditsChip` low-credit/unlimited logic), and Profile menu.
- **Mobile (`390×844`):** Responsive top bar, slide-over drawer with all groups + theme toggle, and clean mobile bottom tab bar using theme tokens (fixing current hardcoded `#14141D` on `MobileTabBar`).

### 4. Screen 01 — Main Dashboard (`src/routes/_authenticated/dashboard.tsx`)
Recreate `01-Main-Dashboard/Dark.png` as canonical layout + token-derived Light & Mobile layouts, wired to real existing Supabase/TanStack Query data (no fabricated numbers):
- **Welcome Hero Banner:** Personalized greeting (`Welcome back, <Name>`), studio subtitle, real summary KPIs (Total Projects, Active/In-Progress, Scheduled Posts, Credits Available — no fabricated "+24% Views" metric), and `+ Create New Project` primary CTA.
- **Quick Creation Strip:** 8 quick tools (`Video`, `Short Reel`, `Documentary`, `Image`, `Thumbnail`, `Carousel`, `Business Promo`, `Ad Creative` / `Captions`), preserving `usePlanAccess` locks and upgrade dialogs.
- **Recent Projects Grid:** Filter tabs (`All`, `Videos`, `Images`, `Carousels`, `Documentaries`), continue-editing highlight, project thumbnails, real status badges, updated timestamps, delete confirmation, and `View All Projects →`.
- **Lower Bento Row:**
  - **Active Generation Jobs:** Queries real `generation_jobs` / `video-job-store` records with honest empty state when idle.
  - **Activity / Content Summary:** Real `projects` + `usage_history` summary (explicitly showing real counts or empty state, never fake analytics charts).
  - **Scheduled Content:** Real `scheduled_posts` query (with honest empty state / link to `/calendar`).
- **Recommended Templates Strip:** Queries real `templates` table (via `listTemplatesFn` or Supabase) with fallback empty/retry state.
- **Right Sidebar Rail:** AI Assistant quick-launch card (navigating to `/create` or `/strategy` with prefilled prompt/intent cleanly labeled), Offer card (`OfferCard`), Credits card (`CreditsCard`), Brand Kit card, and Recent Activity feed (`usage_history`).

### 5. Local Verification & Review Gate
- Support a safe local dev/mock preview mode (when offline / without paid API calls) to render and inspect Screen 01 cleanly in headless browser / Playwright / browser subagent.
- Verify `tsc --noEmit`, `vite build`, ESLint on modified files, dark & light themes, and screenshots at `1440×900` and `390×844`.
- **Stop after Phase 01 + Screen 01 for owner approval.**
