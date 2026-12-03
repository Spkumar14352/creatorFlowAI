# CreatorFlowAI V2 — Authentication Experience & Security Spec (Screens 27, 28, 32)

**Files:** [`src/routes/auth.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/auth.tsx), [`src/routes/forgot-password.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/forgot-password.tsx), [`src/routes/reset-password.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/reset-password.tsx), [`src/lib/auth-redirect.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/auth-redirect.ts)

## 1. Preserved Supabase Core & Improvements
- **Sign In (Screen 27):** Preserves Supabase email/password and direct Google OAuth (`signInWithOAuth`). Adds accessible labels, Eye/EyeOff password visibility toggle, `Forgot password?` link (`/forgot-password`), anti-enumeration generic error messages, and safe post-login redirect (`getSafeAuthRedirect` rejects `//`, cross-origin URLs, and auth route loops).
- **Registration (Screen 28):** Collects `Full Name`, `Email`, `Password` (`>= 8` chars), `Confirm Password`, and mandatory checkbox accepting Terms, Privacy & Refund policies. Displays confirmation notice without fabricating signup promotions beyond the catalog's 50 starter credits.
- **Password Recovery (Screen 32):** `/forgot-password` invokes `supabase.auth.resetPasswordForEmail` redirecting to `${origin}/reset-password` and returns a neutral anti-enumeration response. `/reset-password` validates active session, guards expired/invalid links, checks password confirmation, and invokes `supabase.auth.updateUser({ password })`.
- **OAuth & Security Hygiene:** Legacy Apple button / unused Lovable popup calls removed from visible UI; zero passwords or tokens logged.
