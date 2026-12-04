# CreatorFlowAI V2 — Monthly Financial Review Procedure

1. **Reconcile Revenue & Gateway Fees:** Match settled Razorpay captures & webhook records against `payments` + `subscriptions`, deducting `~2.36%` gateway + GST fee reserve.
2. **Reconcile Variable AI COGS:** Export OpenRouter, fal.ai, and ElevenLabs billing statements; compare against `usage_metering_records.confirmed_micro_usd` (`0` unreconciled drift target).
3. **Evaluate Unit Margin by Plan Tier:** Verify Free, Starter, Creator, Pro, Agency, and Enterprise plans stay inside profitable AI cost ceilings (`simulateInfrastructureFinancials` inside Screen 25).
4. **Check Scaling Trigger Thresholds:** Compare active monthly paying subscribers and render queue wait p95 against `INFRA_SCALING_ROADMAP_7_STAGES` before approving Stage 2–7 infrastructure additions.
5. **Confirm FX Reserve Assumption:** Update `inrPerUsd` rate inside Screen 25 simulator if USD/INR shifts > 2% from baseline (`85`).
