# CreatorFlowAI V2 — Blog & Educational Resource Center (§14)

- **Implementation:** [growth-strategy.ts](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/growth-strategy.ts) (`createBlogRepository`) + [blog.tsx](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/blog.tsx) + SQL `public.marketing_articles`.
- **Editorial Lifecycle:** `draft` -> `review` -> `approved` -> `published` / `unpublished` / `archived`.
- **Guardrails:** Non-admin attempts to approve/publish fail closed (`Forbidden`); updating headline/summary/body recomputes `contentVersionHash` and clears `approvedByAdminId` automatically; zero unreviewed AI drafts auto-publish.
