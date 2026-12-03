# CreatorFlowAI V2 — Growth Metric Dictionary (§23)

All ratios return `null` (rendered cleanly as `"Unavailable"`) whenever denominator is `<= 0` and distinguish `recorded_actual` vs `synthetic_test`:

- **`websiteToRegistrationPct`:** `(registrations / eligibleVisitors) * 100`
- **`activationRatePct`:** `(activatedUsers / registrations) * 100`
- **`paidConversionPct`:** `(payingCustomers / registrations) * 100`
- **`churnRatePct`:** `(churnedCustomers / openingCustomers) * 100`
- **`customerAcquisitionCostUsd`:** `acquisitionExpenditureUsd / payingCustomers`
- **`marketingReturnMultiple`:** `attributableRevenueUsd / acquisitionExpenditureUsd`
