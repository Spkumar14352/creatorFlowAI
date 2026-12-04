# CreatorFlowAI V2 — Release & Safe Rollback Guide

> **Lovable Sync Safety Rule (`AGENTS.md`):** Never force-push, amend pushed commits, or rewrite published Git history on synced branches. Always roll forward with a clean commit or revert commit (`git revert`), never destructive history rewrites.

## 1. Pre-Release Gate Sequence (Required Before Staging / Prod)
1. Run full automated suite: `node scripts/run-phase18-tests.mjs` (`94/94` PASS).
2. Run TypeScript check: `.\node_modules\.bin\tsc.cmd --noEmit` (`exit 0`).
3. Run production bundle build: `node ./node_modules/vite/bin/vite.js build` (`exit 0`).
4. Run `npm audit --omit=dev` (owner local network step) and push/verify staging migrations (`20261202000100..000900`) after `pg_dump` backup.
5. Deploy Vercel Preview first (`npx vercel`), run Playwright verification across `/`, `/pricing`, `/auth`, `/review/demo-client-a`, and inspect logs before `npx vercel --prod`.

## 2. Immediate Safe Rollback Procedure
- **Frontend / Serverless SSR Rollback:** Re-promote the previous verified Vercel deployment in Vercel Dashboard (`Deployments -> Instant Rollback`).
- **Operational Incident Mitigation (Zero Downtime):** Flip Emergency Controls in Screen 25 (`/admin`) to pause `pauseNewChargeableGenerations`, `pauseHeavyVideoRenders`, or disable a single provider while keeping reading, editing, and in-flight refunds alive.
- **Database Rollback (Draft `000900`):** Execute the commented `ROLLBACK SCRIPT` at the bottom of [`20261202000900_phase18_scaling_indexes_workers.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000900_phase18_scaling_indexes_workers.sql) against the isolated snapshot if reverting Phase 18 schema additions.
