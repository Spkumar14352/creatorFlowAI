# CreatorFlowAI V2 — First-Time User Onboarding Architecture (Screen 31)

**Route:** `/onboarding` ([`src/routes/_authenticated/onboarding.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/onboarding.tsx))  
**Persistence & Idempotency:** [`src/lib/production/public-experience.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/public-experience.ts)

## 1. 6-Step Non-Blocking Creator Journey
1. **Welcome:** Introduces ProdXStore's CreatorFlowAI flow with `Start Setup` and `Skip for Now`.
2. **Creator Profile (Optional):** Multi-select roles (`YouTube creator`, `Educational creator`, `Digital marketer`, `Small business`, `Agency`, `Documentary creator`, etc.).
3. **Content Goals:** Selects target outputs (`Long-form videos`, `Shorts & Reels`, `Documentaries`, `Thumbnails`, `Carousels`, etc.).
4. **Language Preferences:** Chooses preferred studio languages (`en`, `te`, `hi`) and default language.
5. **Brand Setup (Optional):** Brand/Channel name + accent color picker.
6. **First Project Launchers:** Direct launchers into `/create`, `/script-editor`, `/templates`, `/assistant`, or `/dashboard` with zero automatic paid AI charges.

## 2. Idempotency & Return Behavior
- `completeOnboardingIdempotent(state)` prevents duplicate onboarding completion events or duplicate project/credit creation across browser refreshes.
- `shouldRedirectToOnboarding` directs only new sessions (`not_started` / `in_progress`); returning creators with `completed` or `skipped` status go straight to `/dashboard`, with a `Revisit Onboarding` link inside `/help`.
