# CreatorFlowAI V2 — Commercial, Legal & Privacy Launch Checklist (Stage 12B)

> **Important Disclaimer:** Technical engineering controls below support commercial operations, but CreatorFlowAI is **NOT represented as legally certified** until reviewed and approved by the business owner / legal counsel for Indian SaaS & international commerce.

| Area | Technical Implementation Verified (Local) | Required Owner / Legal Sign-Off Before Public Launch |
|---|---|---|
| **Terms, Privacy, Refund & Contact Pages** | Live routes `/terms`, `/privacy`, `/refund-policy`, `/contact` linked in Signup checkbox (`auth.tsx`) & Footer (`public-shell.tsx`) | Approve AI output rights, cancellation/refund window (`refund-policy.tsx`), governing jurisdiction & grievance officer details (`LEGAL-POLICY-APPROVAL-CHECKLIST.md`) |
| **Credit Consumption & Auto-Refund** | Atomic `reserve_credits` -> `finalize_credits` -> `refund_credits` (`credits-guard.server.ts`) & Screen 24 Reserve/Settle explainer | Confirm unused credit rollover policy & free-tier anti-abuse quotas |
| **GST / Tax & Invoicing (India + Global)** | INR paise authoritative server catalog (`razorpay.functions.ts`) + GST receipt formatting (`/invoices`) | Enter verified ProdXStore business legal name, GSTIN (when registered), SAC code & invoice footer |
| **AI Disclosures & Open-Weight Licensing** | Non-commercial models (`qwen2.5:3b`, `FLUX.1-dev`) programmatically blocked (`model-manager.ts`); heavy local weights deferred (`Phase 06A`) | Ensure customer Terms disclose cloud AI sub-processors (OpenRouter / `fal.ai`) |
| **Customer Data Export & Deletion** | Settings (`settings.tsx`) JSON workspace export & cache clear | Verify full account + Supabase Storage cascade deletion flow in staging |
| **Marketing Claims Honesty (`DEF-08`, `DEF-12`)** | Invented testimonials removed (`index.tsx`); `/features`, `/use-cases` & `/how-it-works` disclose staged OAuth reviews & manual scheduling | Maintain strict non-deceptive capability labels until YouTube/Meta App Reviews approve live scopes |
| **Growth, Referrals & Affiliates (Phase 14)** | Inactive Referral (`programActive: false`) & Affiliate (`payoutsEnabled: false`) infra + consent leads & `/blog` opt-in form verified | Owner must explicitly approve referral credit amounts, affiliate commission %, tax/GST rules, and email SMTP before activating growth rewards |
