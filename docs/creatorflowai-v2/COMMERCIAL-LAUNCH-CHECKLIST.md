# CreatorFlowAI V2 — Commercial, Legal & Privacy Launch Checklist (§31)

> **Important Disclaimer:** Technical engineering controls below support commercial operations, but CreatorFlowAI is **NOT represented as legally certified** until reviewed by qualified counsel for Indian SaaS & international commerce. Legal text presentation on public pages is scheduled for **Phase 11**.

| Area | Technical Implementation Present | Required Owner / Legal Decisions Before Launch |
|---|---|---|
| **Terms, Privacy, Refund & Cancellation Pages** | Implemented (`/terms`, `/privacy`, `/refund-policy`, `/contact`) & linked in Signup + Footer | Legal review of AI terms, refund window, credit expiration rules & governing jurisdiction prior to launch (see `LEGAL-POLICY-APPROVAL-CHECKLIST.md`) |
| **Credit Usage, Overages & Cancellation** | Server credit reservation/refund (`credits-guard.server.ts`), `cancelAutopay` & Screen 24 sub-nav implemented | Confirm monthly unused credit rollover policy & free-tier anti-abuse limits |
| **GST / Tax & Invoicing (India + Global)** | INR paise Razorpay conversion audit + PDF receipts (`/invoices`) | Obtain/enter verified business legal name, SAC/HSN codes, GSTIN (when applicable) & invoice footer metadata |
| **AI Disclosures & Third-Party Licensing** | Model licenses enforced (`model-manager.ts` blocks non-commercial weights like `qwen2.5:3b` / `FLUX.1-dev` cleanly) | Include clear AI-generated output ownership & third-party API terms in Terms of Service |
| **Customer Data Export & Deletion** | Settings (`settings.tsx`) includes JSON/ZIP workspace export & cache clear | Verify full Supabase account + Storage cascade deletion endpoint prior to public launch |
| **Publishing & Marketing Claims** | Heuristic scores labeled (`not real CTR`); sample analytics labeled; unsupported channels gated | Ensure marketing copy in Phase 11 does not promise unverified local models or unsupported auto-publishing |
