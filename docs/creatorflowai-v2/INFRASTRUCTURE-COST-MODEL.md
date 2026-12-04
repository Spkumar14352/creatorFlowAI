# CreatorFlowAI V2 — Infrastructure Cost & Financial Model

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`simulateInfrastructureFinancials`)  
**Interactive UI:** Screen 25 -> **Infrastructure Scaling & Operations Control Center** -> `Capacity & Infra FinOps` tab

> **Simulation Notice:** Outputs depend on owner-verified FX (`INR/USD`, default `85`), paying subscriber conversion rate, ARPU, and average external AI API usage. Pricing tiers and credit conversion rules were NOT modified in Phase 18.

## Formula & Guardrails
1. **Gross Monthly Revenue (INR):** `activePayingSubscribers * arpuInr`
2. **Payment Gateway Fee (INR):** `round(grossMonthlyRevenueInr * 0.0236)` (illustrative 2% + 18% GST Razorpay blended reserve)
3. **External AI API Spend (INR):** `round(activePayingSubscribers * avgAiCostPerSubscriberUsd * fx)`
4. **Fixed Infrastructure Spend (INR):** `round(fixedInfraUsd * fx)`
5. **Operating Margin Health Status:**
   - `healthy_profitable`: gross operating margin `>= 45%`
   - `thin_margin_warning`: `15% <= margin < 45%`
   - `loss_risk`: `margin < 15%`
