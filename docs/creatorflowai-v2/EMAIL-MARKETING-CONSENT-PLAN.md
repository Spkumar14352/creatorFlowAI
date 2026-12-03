# CreatorFlowAI V2 — Consent-Based Email Marketing Architecture (§19)

- **Strict Boundary:** Transactional emails (signup verification, password reset, Razorpay receipts, security alerts) remain strictly separate from opt-in marketing updates (`createEmailConsentDispatcher`).
- **Safety Guarantees (Scenario E):** `0` external marketing emails dispatched (`local_mock_preview` only); zero auto-subscription upon registration; duplicate `email::campaignId` blocked (`blocked_duplicate`); unsubscribe adds to `email_suppressions` (`unsubscribeEmail`) and blocks subsequent marketing dispatches cleanly (`blocked_suppressed`).
