# CreatorFlowAI V2 — Unit Economics & Break-Even Analysis

**Credit Conversion Formula:**
- Lowest customer credit price floor: `CREDIT_FLOOR_USD = $0.0108 / credit`.
- External provider markup policy: `MARKUP = 2.0` -> maximum target provider cost at floor = `$0.0054 / credit` (`50%` AI-only ceiling before infra/gateway/refunds).

## Sample Read-Only FinOps Baseline (`runReadOnlyFinancialSimulation`)
Using the active Creator plan (`$19/mo`, `1,000` credits, `2.0%` Razorpay fee, `2.0%` refund reserve, `$0.50` combined render+storage estimate, `$0.0108` worst-case blended cost/credit):
- **At 68% average credit utilization (`680` credits):**
  - Gross collection: `$19.00`, Net recognized (after 2% fee + 2% refund): `$18.24`
  - Direct AI + Infra Cost: `680 × $0.0108 + $0.50 = $7.84`
  - Estimated Gross Contribution: **`$10.40 / sub (~57.0% Gross Margin)`**
- **100% Worst-Case Usage Exposure:**
  - `1,000 × $0.0108 + $0.50 = $11.30` -> even at 100% utilization against `CREDIT_FLOOR_USD`, Creator yields `+$6.94/sub` (`$0.00` loss exposure under credit floor pricing; `maxSustainableCreditsAtZeroMargin ≈ 1,642 cr/sub`).
- **Safety Mechanism:** Screen 25 FinOps Simulator flags any hypothetical bundle where `potentialLossUnder100PctUsageUsd > 0` before any proposal is submitted for owner approval.
