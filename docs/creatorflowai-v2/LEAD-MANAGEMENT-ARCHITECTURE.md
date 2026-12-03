# CreatorFlowAI V2 — Consent-Based Lead & Waitlist Management (§16)

- **Implementation:** `createLeadStore` ([growth-operations.ts](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/growth-operations.ts)), opt-in form on `/blog`, and `public.marketing_leads` / `public.email_suppressions`.
- **Privacy Controls:** Requires explicit email + opt-in consent (`marketingConsent` checkbox or specific staged feature waitlist), captures preferred EN/TE/HI language, tracks `new -> interested -> registered -> activated -> converted -> unsubscribed -> archived`, never scrapes emails, never buys lead lists, and enforces admin-only CRM access.
