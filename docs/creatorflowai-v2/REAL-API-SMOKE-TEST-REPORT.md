# CreatorFlowAI V2 — Real-API Capped Smoke Test Report (Phase 12)

**Execution Status:** **NOT EXECUTED (`INR 0 / $0` External API Spend Preserved)**  
**Pre-Authorization Budget Proposed:** **`<= $1.00 USD / ₹85 INR` Hard Total Cap**

---

## Prepared Smoke Test Plan (Requires Explicit Owner Budget Approval)

| Call # | Capability / Engine | Provider & Model | Max Allowed Cost Cap | Expected Acceptance Check | Current Status |
|---|---|---|---|---|---|
| 1 | Text Publish Kit (`FlowWriter`) | OpenRouter (`google/gemini-2.5-flash`) | `<= $0.05` | EN + TE JSON schema validation + Supabase `reserve_credits` / `finalize_credits` round-trip | Pending Approval |
| 2 | Script + Translation (`FlowTranslate`) | OpenRouter (`google/gemini-2.5-flash`) | `<= $0.05` | Bilingual EN -> Telugu script integrity + atomic ledger settlement | Pending Approval |
| 3 | Thumbnail / Image Gen (`FlowImage`) | `fal.ai` (`fal-ai/flux/schnell`) | `<= $0.10` | Non-zero PNG/WEBP uploaded to Supabase Storage & registered in Media Library | Pending Approval |
| 4 | Short Motion Clip (`FlowMotion`) | `fal.ai` (`5s` test clip) | `<= $0.45` | Valid MP4 asset persisted + verified playable | Pending Approval |
| 5 | Voiceover (`FlowVoice`) | `fal.ai` ElevenLabs Turbo v2.5 (`<= 120 chars`) | `<= $0.10` | Non-zero MP3/WAV audio streamed cleanly | Pending Approval |
| 6 | Stock Search | Pixabay Free Search API | `$0.00` | Valid royalty-free media search results returned | Pending Approval |
| 7 | Razorpay Checkout | Razorpay **Test Mode** (`rzp_test_*`) | `$0.00` real money | Order quote (`₹499` / pack), HMAC callback, webhook idempotency verify | Pending Approval |

> **Hard Safety Control:** Even upon approval, `provider_spending_limits` (`$0.50/gen` ceiling) and OpenRouter/fal key balance caps must remain active so total smoke expenditure never exceeds `$1.00 / ₹85`.
