# CreatorFlowAI V2 — Production Operating Costs & Financial Projections (Stage 12B)

**Current Phase 12 Spend Executed:** **`INR 0 / $0`**  
**Pricing Baseline Guard:** Preserves existing platform pricing, credit packs, `CREDIT_FLOOR_USD = 0.0108`, and `MARKUP = 2.0`.

---

## 1. Monthly Fixed Infrastructure Tiers (Estimated Owner Choices)

| Infrastructure Component | Beta / Initial Lean Stack | Growth Production Stack | Notes |
|---|---|---|---|
| **Vercel Hosting** | Hobby (`$0/mo`, non-commercial/beta eval only; verify ToS for commercial launch) | Pro (`~$20/mo`) | Required for commercial team SLA & longer serverless timeouts |
| **Supabase Database & Auth** | Free (`$0/mo`, no automated PITR backups) | Pro (`~$25/mo`) | **Pro strongly recommended before paid launch** for daily backups & PITR |
| **External Render Worker (FFmpeg)** | Scale-to-zero Cloud Run / Fly.io (`~$0–$8/mo` low volume) | Dedicated `2–4 vCPU / 4 GB RAM` (`~$15–$35/mo`) | **Mandatory** for public >10s 1080p MP4 renders & bulk ZIPs (`DEF-06`) |
| **Custom Domain & Transactional Email (SMTP)** | Free DNS + Resend/Brevo Free Tier (`$0/mo`) | Custom SMTP (`~$0–$20/mo`) | Required for reliable verification & password reset inbox delivery |
| **Total Estimated Fixed Floor** | **`~$0–$8/mo` (Staging/Eval Only)** | **`~$60–$100/mo` Commercial Ready** | Excludes variable usage-backed AI API costs |

## 2. Variable AI Unit Economics (`API-First`)

- **Approved Protection Caps (Defaults Active):** `$0.50 / generation`, `$25 / day`, `$250 / month` global circuit breaker (`provider_spending_limits`).
- **Gross Margin Guard:** Credit consumption settles in integer micro-USD (`MARKUP = 2.0`, floor `$0.0108/credit`), keeping gross margin positive across OpenRouter (`gemini-2.5-flash`) and `fal.ai` endpoints unless unknown/unregistered vendor pricing triggers explicit Cost Estimator `"pricing unavailable"` blocks.
