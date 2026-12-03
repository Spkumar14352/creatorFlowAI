# CreatorFlowAI V2 — Usage Metering & Telemetry Architecture

**SQL Table:** `public.usage_metering_records` (in [`supabase/migrations/20261202000400_phase09_commercial_admin.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000400_phase09_commercial_admin.sql))  
**TypeScript Contracts:** `UsageMeterEntry` in [`src/lib/production/finops-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/finops-intelligence.ts)

## 1. Recorded Dimensions Per AI / Render Event
- **Identity & Scope:** `usageId`, `userId`, `projectId`, `seriesId`, `planCode`, `pricingVersion`.
- **Engine & Provider:** `engineId` (e.g. `flow-writer`, `flow-render`), `provider` (`openrouter`, `fal`, `ffmpeg-cpu-local`), `modelId`, `operation`, `quantity`, `billingUnit`.
- **Precision Monetary Accounting:** `estimatedMicroUsd` (`bigint`, `1 USD = 1,000,000 micro-USD`), `confirmedMicroUsd` (nullable until vendor invoice confirmation), `fxUsdToInr`, `fxSource`, `customerCreditsCharged`.
- **Truthful Status:** `reconciliationStatus` strictly typed as `"estimated" | "confirmed" | "unreconciled" | "unavailable"`.

## 2. Integrity Guarantee
If an API provider does not return pricing metadata, `estimatedMicroUsd` and `confirmedMicroUsd` remain `null` (`reconciliationStatus: "unavailable"`) so FinOps dashboards flag `dataCompleteness: "incomplete"` rather than understating expenses as `$0`.
