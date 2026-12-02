# FlowResearch Architecture (`src/lib/production/flow-research.ts`)

- **Capabilities:** Organizes user notes, uploaded docs, project research, and authorized public URLs into structured `DocumentaryResearchBrief` objects with explicit provenance (`source_supported`, `user_provided`, `ai_interpretation`, `unverified`).
- **Guardrails:** `isLiveWebSearch: false`; never fabricates citations or presents offline LLM training knowledge as live web research.
