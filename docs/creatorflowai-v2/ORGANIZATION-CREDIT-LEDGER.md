# CreatorFlowAI V2 — Organization Shared Credit Ledger (Phase 17)

**Last Updated:** 2026-12-03  
**Source:** `createEnterpriseWalletSystem` in [`enterprise-finops.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-finops.ts) · UI `34J` in [`EnterpriseBillingPanel.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/enterprise/EnterpriseBillingPanel.tsx)

## Accounting & Separation Rules
- Separate authoritative scopes: `personal:<userId>` vs `org:<orgId>`.
- `authorizeAndReserveSpend()` enforces `declaredContextKind` matches `payer.kind`, blocking silent borrowing between Personal and Organization balances.
- Supports `availableCredits`, `reservedCredits`, `settledCredits`, and `releasedCredits` with idempotency keys and atomic concurrent lock-and-deduct semantics.
