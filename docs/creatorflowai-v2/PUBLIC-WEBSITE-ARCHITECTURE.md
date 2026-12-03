# CreatorFlowAI V2 — Public Website Architecture (Phase 11)

**Brand:** CreatorFlowAI by ProdXStore (*"From Idea to Ready-to-Publish Content."*)  
**Shared Shell:** [`src/components/public-shell.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/public-shell.tsx)  
**Shared Capabilities & Domain Data:** [`src/lib/production/public-experience.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/public-experience.ts)

## 1. Shell & Navigation Isolation
- Separate from the authenticated sidebar shell (`AppShell` in `src/routes/_authenticated/route.tsx`), avoiding any redirect loops between `/` and `/dashboard`.
- Header includes: Brand mark + `by ProdXStore`, responsive primary nav (`Home`, `Features`, `How It Works`, `Pricing`, `Help Center`), `SiteLanguageSwitcher`, persistent `dark | light | system` `useTheme()` toggle, `lg:hidden` mobile hamburger drawer (remediated to prevent `768px–1023px` tablet wrap), and dynamic workspace/signup CTAs (`Open Workspace` for signed-in sessions; `Sign In` + `Get Started` for guests).
- Footer displays legal & support links (`/terms`, `/privacy`, `/refund-policy`, `/contact`, `SUPPORT_EMAIL`).
