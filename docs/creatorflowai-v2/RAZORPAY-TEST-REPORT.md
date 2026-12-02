# CreatorFlowAI V2 — Razorpay Validation Report

**Verification Mode:** Offline Unit, Crypto, Tampering & Webhook Dedupe Verification (`INR 0` charged; zero live checkouts run).

## 1. Server Code & Flow Verification
- **Server-Computed INR Pricing (`src/lib/razorpay.functions.ts` & `src/lib/production/commercial-systems.ts`):**
  - `createRazorpayOrder` & `createRazorpayPlanOrder` resolve catalog prices from `CREDIT_PACKS` / `pricing_plans` and apply server-only `resolveUsdInrRate()` + `quoteOffer()`. Client-submitted amounts are ignored or rejected (`amount_tampering_detected` in `buildAuthorizedRazorpayOrderQuote`).
- **Constant-Time HMAC-SHA256 Validation:**
  - `verifyRazorpayPayment` and `/api/public/webhooks/razorpay` validate `razorpay_order_id|razorpay_payment_id` and raw webhook JSON body using `crypto.timingSafeEqual`.
- **Double-Grant & Replay Prevention:**
  - Both checkout verification (`verifyRazorpayPayment`) and webhook handler (`/api/public/webhooks/razorpay`) perform atomic conditional claim `.update({ status: "success" }).eq("status", "pending").select("id")` + `createPaymentReconciliationStore()` event deduplication so a simultaneous browser callback + webhook never grants credits twice.
  - Refund events (`refund.processed`) reverse granted credits cleanly in reconciliation logic.
- **UI & Sub-Routes:** Screen 24 (`/billing`, `/invoices`) exposes Test/Live verification notice, GST receipt downloads, and Razorpay webhook debugger route (`/admin/webhooks`).

## 2. Live Gateway Gate
- **Staging Live Checkout Test:** Real Razorpay Test-Mode interactive browser card/UPI checkout was **not executed** during offline validation; `.env.local` contains `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` (unverified until staging test order call).
