# CreatorFlowAI V2 — Help Center & Support Architecture (Screen 33)

**Route:** `/help` ([`src/routes/help.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/help.tsx))  
**Backend Support Bridge:** [`src/lib/support-chat.functions.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/support-chat.functions.ts) (`sendSupportChat`) + [`createSupportTicketStore`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/public-experience.ts)

## 1. Self-Service Knowledge Base & Troubleshooting
- Instant client search across `title`, `summary`, `keywords`, and `body` verified on desktop Chromium (`"Telugu"` search + category filter pass).
- Six structured categories (`Getting Started`, `AI Content Creation`, `Professional Editing`, `Automation & Vault`, `Billing & Credits`, `Troubleshooting`).
- Article helpfulness voting, direct `Revisit Onboarding` link for signed-in users, and transparent troubleshooting guidance disclosing mock social OAuth / unconfigured STT boundaries.

## 2. Owner-Scoped Ticket Security
- Anonymous visitors see a clean Sign In prompt (`/auth?next=/help`) and direct link to `/contact` (`SUPPORT_EMAIL`: `prodxstoresupport@gmail.com`) without exposing any customer data.
- `createSupportTicketStore` and `validateSupportAttachment` enforce strict `ownerUserId` equality (`getTicketById(ticketId, otherUser)` returns `allowed: false`), filename path-traversal rejection, and 5 MB attachment cap.
