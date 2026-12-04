# CreatorFlowAI V2 — Owner Operating Manual

**Parent Brand:** ProdXStore  
**Control Plane:** Screen 25 (`/admin`) — mounts `AdminCommercialControlSuite`, `AdminGrowthControlSuite`, `AdminAiCostIntelligenceSuite`, `AdminInfrastructureControlCenter`, and `AdminNativeRuntimePanel`.

## Core Operating Rules
1. **Launch-Safe Cost Philosophy:** Keep heavy native GPU nodes (`FlowImage`, `FlowMotion`, `FlowVoice`) disabled (`Deferred`) until paid subscriber volume justifies fixed GPU commitments inside Screen 25's Simulator.
2. **Pricing & Credits Separation:** Customer pricing changes require owner approval (`pricing_plan_proposals`). Emergency operational pauses NEVER mutate customer credit balances and ALWAYS allow in-flight reservations to settle or release cleanly.
3. **Human Approval Gate:** All external social auto-publishing and campaign dispatches remain gated behind explicit human hash-bound approval (`invalidateProjectApprovalsOnEdit` clears stale approvals on edits).
4. **Incident Escalation Order:** If provider 401/404/429 rates spike, use Screen 25 -> **Providers & Emergency** tab with a clear audit reason to toggle the specific provider/operation pause rather than disabling the whole SaaS.
