# CreatorFlowAI V2 — Public Product Marketing Claims Register

All public copy across `/` (`index.tsx`), `/features` (`features.tsx`), `/pricing` (`pricing.tsx`), and `/help` (`help.tsx`) audited against `PRODUCTION-FEATURE-AVAILABILITY.md`:

| Claim Category | Previous State (Pre-Phase 11) | Remediated Phase 11 Status | Truthfulness Guarantee |
|---|---|---|---|
| **Testimonials / Customer Counts** | `index.tsx` imported `VideoTestimonialsSection` & `WrittenTestimonialsSection` with `pravatar.cc` placeholders | **Removed completely from homepage (`index.tsx`)** | Verified by unit test: zero invented quotes, reviews, or user counts |
| **Social Auto-Publishing** | `index.tsx` & `features.tsx` claimed *"Direct publishing is live for YouTube"* | **Updated everywhere to honest staged disclosure** | Explicitly states Export ZIP/MP4 live now; external OAuth auto-publishing pending platform App Reviews |
| **Local Heavy Open-Weight Models** | N/A | **Excluded from marketing (`VERIFIED_PUBLIC_FEATURES`)** | Zero mention of deferred Qwen / Wan / Faster Whisper / FLUX local downloads |
| **Cloud Video Rendering** | Undisclosed Vercel serverless note | **Labeled `"FFmpeg Local / Worker Export"` in `/features` & `/help`** | Discloses external render worker requirement accurately |
| **Regional Languages (EN/TE/HI)** | Promised general "Voice selection" | **Explicitly highlights Reusable Visual Master + recommends human review** | Matches `MEDIA-VALIDATION-REPORT.md` |
