# CreatorFlowAI V2 — Public & Auth Route Inventory

| Route | Screen / Role | File | Indexing Policy | Verification Status |
|---|---|---|---|---|
| `/` | Screen 26 Public Landing Page | `src/routes/index.tsx` | Indexed (`sitemap.xml`) | Build, Unit, Desktop Dark/Light & Mobile verified |
| `/features` | Screen 30 Features Showcase | `src/routes/features.tsx` | Indexed (`sitemap.xml`) | Build, Unit & Desktop verified |
| `/how-it-works` | Workflow Walkthrough Page | `src/routes/how-it-works.tsx` | Indexed (`sitemap.xml`) | Build verified |
| `/pricing` | Screen 29 Public Pricing & Packs | `src/routes/pricing.tsx` | Indexed (`sitemap.xml`) | Build, Unit & Desktop verified |
| `/help` | Screen 33 Help Center & Support | `src/routes/help.tsx` | Indexed (`sitemap.xml`) | Build, Search & Category DOM tested |
| `/contact` | Support & Contact Form | `src/routes/contact.tsx` | Indexed (`sitemap.xml`) | Build verified |
| `/terms`, `/privacy`, `/refund-policy` | Legal Policy Pages (Draft Notice) | `terms.tsx`, `privacy.tsx`, `refund-policy.tsx` | Indexed (`sitemap.xml`) | Build verified (owner legal review pending) |
| `/auth` | Screen 27 Sign In & Screen 28 Sign Up | `src/routes/auth.tsx` | Excluded (`robots.txt`, `noindex`) | Build, Unit, Toggle & Mobile verified |
| `/auth-callback` | OAuth Exchange Handler | `src/routes/auth-callback.tsx` | Excluded (`robots.txt`) | Preserved intact |
| `/forgot-password`, `/reset-password` | Screen 32 Password Recovery | `forgot-password.tsx`, `reset-password.tsx` | Excluded (`robots.txt`, `noindex`) | Build, Unit & Routing verified |
| `/_authenticated/onboarding` | Screen 31 First-Time Onboarding | `src/routes/_authenticated/onboarding.tsx` | Disallowed (`robots.txt`, Auth gated) | Build & Idempotency Unit tested |
