# CreatorFlowAI V2 — Advanced AI Orchestrator Architecture (§7–§8)

- **Registry:** 25 specialized agent contracts (`A01..A25` across Planning/Research, Script/Content, Media Generation, Production/Publishing, Management/Operations) in `AGENT_REGISTRY_25`.
- **Orchestrator (`createAdvancedOrchestrator`):** Resolves explicit DAG dependencies (`dependsOnTaskIds`), creates `AgentTaskContract` payloads bound strictly to `workspaceId` (`workspace_scoped`), checks `validateAgentPermissions`, validates step & run budget headroom, pauses at human approval gates (`status: "awaiting_approval"`), and blocks cross-workspace execution.
- **Process Discipline:** Agents are bounded, schema-validated task executors sharing existing API/deterministic engines — zero continuously looping autonomous daemons.
