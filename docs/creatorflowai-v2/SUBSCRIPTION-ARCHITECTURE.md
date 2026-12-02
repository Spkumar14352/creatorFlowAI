# CreatorFlowAI V2 — Subscription & Entitlement Architecture

**Authoritative Routes & Server Functions:**
- `src/routes/pricing.tsx`, `src/routes/_authenticated/billing.tsx`
- `src/lib/pricing.functions.ts`, `src/lib/plan-access.ts`, `src/lib/razorpay.functions.ts`, `src/lib/razorpay-autopay.functions.ts`

## 1. Subscription States
Reuses Supabase `subscriptions` and `profiles` without modifying existing plan entitlements:
- `free` (default signup credits: `50`)
- `active` (monthly / yearly recurring via Razorpay subscription or verified one-time term)
- `trialing` (isolated preview/trial status)
- `halted` (renewal payment failed across retries — UI displays recovery CTA)
- `cancelled` (auto-renew disabled via `cancelAutopay`)

## 2. Entitlement Resolution Flow
1. Server query (`getMySubscription` / `useAccess`) resolves admin override, `subscriptions` row, `lifetime_access`, and active `plan_name`.
2. Route gating (`PlanGate`, `HIDDEN_PATHS`, `getPlanRequirement`) strictly controls feature tier unlocks (`/approvals` -> `creator`, `/analytics` & `/agents` -> `pro`, `/marketplace` hidden).
3. Subscription changes remain strictly server-only (`"Users insert own subscription"` / `"Users update own subscription"` self-write RLS policies remain dropped).
