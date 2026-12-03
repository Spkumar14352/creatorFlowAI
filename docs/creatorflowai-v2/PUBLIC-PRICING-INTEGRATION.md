# CreatorFlowAI V2 — Public Pricing Integration (Screen 29)

**Route:** `/pricing` ([`src/routes/pricing.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/pricing.tsx))  
**Authoritative Data Sources:** `listPricingPlans()` (`src/lib/pricing.functions.ts` -> Supabase `pricing_plans`) and `CREDIT_PACKS` (`src/lib/constants.ts`).

## 1. Verified Alignment With Phase 09 Catalog
- Zero separate hard-coded marketing prices; cards display live monthly/yearly/lifetime database catalog pricing (`Free $0`, `Starter $9`, `Creator $19`, `Pro $39`, lifetimes, `50` starter signup credits).
- Added dedicated **How Credits & Entitlements Work** section detailing exact lifecycle (`1. Reserve` -> `2. Validate & Settle` -> `3. Automatic Refund on Provider Failure` -> `4. Publishing Scope` disclosing OAuth App Review status).
- Preserved Razorpay server quote/order verification (`createRazorpayOrder`, `createRazorpayPlanOrder`, `verifyRazorpayPayment`, `createAutopaySubscription`) and unauthenticated plan selection -> `/auth?next=/pricing` return flow.
