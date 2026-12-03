# CreatorFlowAI V2 — Razorpay Integration & Test-Mode Safety Plan

**Modules:** `src/lib/razorpay.functions.ts`, `src/lib/razorpay-autopay.functions.ts`, `src/routes/_authenticated/admin.payments.tsx`, `src/lib/production/commercial-systems.ts`

## 1. Mode & Key Security
- Live production keys or real charges are **never** invoked in development or automated testing (`INR 0 / $0` spent during Phase 09 verification).
- Secrets (`RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) are stored exclusively server-side in gitignored `.env.local` or Vercel Server Environment Variables (never prefixed `VITE_`).
- Admin logs automatically mask any accidental `rzp_test_*` or `rzp_live_*` key occurrences (`[REDACTED_RZP_KEY]`).

## 2. Server-Side Order Quote & Tampering Defense
`buildAuthorizedRazorpayOrderQuote` computes authoritative integer INR paise directly from server catalog prices (`PLANS`, `CREDIT_PACKS`), approved discount percentage, and server FX rate (`resolveUsdInrRate`):
- Rejects zero or negative FX rates (`invalid_fx_rate`).
- Compares optional client-submitted paise to computed server paise and rejects any discrepancy (`amount_tampering_detected`).

## 3. Constant-Time HMAC-SHA256 Verification
- Both Razorpay checkout callback payloads (`orderId|paymentId`) and raw webhook bodies are verified via Web Crypto HMAC-SHA256 (`computeHmacSha256Hex` + XOR constant-time comparison in `verifyRazorpaySignatureHmac`).
