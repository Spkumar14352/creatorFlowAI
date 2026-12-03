# CreatorFlowAI V2 — Inactive Affiliate & Creator Partner Architecture (§18)

- **Status:** **INACTIVE / TEST-ONLY (`payoutsEnabled: false`, zero real payouts or bank data collection)**.
- **Implementation:** `createAffiliateStore` ([growth-operations.ts](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/growth-operations.ts)) + SQL `affiliate_profiles` / `affiliate_conversions`.
- **Verified Rules (Scenario D):** Mandatory partner advertising disclosure (`disclosureAccepted: true`), admin application review (`approveAffiliate`), server-only Razorpay payment verification (`serverPaymentVerified: true`), duplicate `paymentOrderId` block, commission computed net of taxes, and instant commission zeroing (`reversed_refund` / `reversed_chargeback`) on refunds.
