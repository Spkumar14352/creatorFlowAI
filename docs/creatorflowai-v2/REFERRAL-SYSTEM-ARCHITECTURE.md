# CreatorFlowAI V2 — Inactive Referral Infrastructure (§17)

- **Status:** **INACTIVE / TEST-ONLY (`programActive: false`, `actualProductionCreditsGranted: 0`)** pending owner commercial reward approval.
- **Implementation:** `createReferralStore` ([growth-operations.ts](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/growth-operations.ts)) + SQL `referral_codes` / `referral_events` (`CHECK (referrer_user_id <> referred_user_id)`).
- **Verified Anti-Fraud Guards (Scenario C):** Blocks client-only unverified triggers, rejects self-referrals, enforces one claim per `referredUserId`, and mints zero live production credits while disabled.
