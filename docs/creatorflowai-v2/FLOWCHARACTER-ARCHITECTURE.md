# FlowCharacter Architecture (`src/lib/production/flow-character.ts`)

- **Capabilities:** Builds multi-angle reference plans (`front`, `side`, `three_quarter`, expressions, `in_scene`) via `buildCharacterMultiAnglePlan`, preserving character Bible traits, clothing locks, and approved reference provenance.
- **Guardrails:** Never fabricates character similarity scores (`similarityMetricNote`); LoRA training blocked unless separately approved; depends on `FlowImage` GPU worker.
