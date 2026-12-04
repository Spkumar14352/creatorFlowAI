# CreatorFlowAI V2 — Monthly Operating Costs & Zero-Spend Guide

## 1. Current Local Phase 18 Verification & Baseline Spend
- **Phase 16–18 Verified Additional External API Spend:** **`INR 0 / $0`**
- **Existing Pre-Phase 16 OpenRouter Credit Balance (observed `.env.local`):** `$9.39950613` remaining (protected, untouched in Phase 18).

## 2. Hypothetical Infrastructure Fixed Cost Baseline (Excl. Metered AI API COGS)
Per `SCALE_TIERS_100_1K_10K` in [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts):
- **Stage 1 Baseline (`~100` Users, `1` CPU Render Worker):** ~**`$73.30 / month`** (`~₹6,230/mo` @ ₹85/$) — Vercel + Supabase + 1 CPU render container.
- **Stage 4/5 Scale (`~1,000` Users, `3` CPU Render Workers):** ~**`$221.95 / month`** (`~₹18,866/mo` @ ₹85/$).
- **Stage 7 Scale (`~10,000` Users, `23` CPU Render Workers, optional GPU still off):** ~**`$1,093.53 / month`** (`~₹92,950/mo` @ ₹85/$).

> **Important:** Variable external AI API spend (OpenRouter, fal.ai, ElevenLabs) depends strictly on customer generation mix and live provider tariffs. Always verify provider dashboards before adjusting customer tier pricing.
