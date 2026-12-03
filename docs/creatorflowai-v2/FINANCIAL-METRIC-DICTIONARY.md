# CreatorFlowAI V2 — Financial Metric Dictionary

**Implementation:** [`src/lib/production/finops-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/finops-intelligence.ts) (`computeUnitEconomics`, `runReadOnlyFinancialSimulation`)

| Metric | Exact Definition & Unit | Guardrail / Distinction |
|---|---|---|
| **Collected Cash (`collectedCashUsdCents`)** | Gross cash collected from Razorpay checkouts (`integer USD cents` / INR paise settled) | Distinct from Recognized Revenue; refunds deducted separately |
| **Recognized Net Revenue (`recognizedRevenueUsdCents`)** | `max(0, recognizedRevenueUsdCents - refundedUsdCents)` | Integer cent arithmetic; avoids IEEE-754 float rounding error |
| **Direct Provider Cost (`directProviderCostMicroUsd`)** | Sum of `confirmedMicroUsd ?? estimatedMicroUsd` across `usage_metering_records` | Integer `micro-USD` (`1 USD = 1,000,000 micro-USD`) |
| **Data Completeness (`dataCompleteness`)** | `"complete"` if all metered items carry cost estimates/confirmations; `"incomplete"` otherwise | If any item is `"unavailable"` (`null`), `grossProfitUsdCents` & `grossMarginPercent` MUST return `null` |
| **Gross Profit & Gross Margin (`grossProfitUsdCents`, `grossMarginPercent`)** | `(Net Recognized Revenue - Direct Service Delivery Cost) / Net Recognized Revenue` | Explicit UI/API disclaimer: excludes fixed engineering, salaries, taxes, & SaaS overhead (**NOT Net Profit**) |
| **Effective Cost per Credit (`effectiveCostPerCreditMicroUsd`)** | `round(directProviderCostMicroUsd / totalCreditsCharged)` | Compared against `CREDIT_FLOOR_USD = $0.0108` (`10,800 micro-USD`) |
| **Simulator Output (`FinancialSimulationOutput`)** | Models proposed plan price, credit count, utilization %, gateway fee %, & refund rate % | Strictly tagged `{ hypothetical: true, mutatesLivePricing: false }` |
