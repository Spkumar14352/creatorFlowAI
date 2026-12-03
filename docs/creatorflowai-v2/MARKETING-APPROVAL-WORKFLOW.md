# CreatorFlowAI V2 — Marketing Asset & Spend Approval Workflow (§28)

1. **Content & Channel Lock:** Promo videos, articles, emails, and affiliate creatives pass through `createApprovalCenter` (`pending` -> `approved` by human reviewer only) bound to exact `contentVersionHash` + intended distribution channel.
2. **Edit Invalidation:** Updating title, copy, or media invalidates prior approval (`approvedByAdminId = null`) requiring fresh sign-off.
3. **Budget Isolation:** Approving promotional media never authorizes ad or AI expenditure (`budgetApprovedByOwner: false` until separate financial approval).
