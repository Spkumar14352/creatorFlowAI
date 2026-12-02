# FlowTranslate Architecture (`src/lib/production/flow-translate.ts` + `.server.ts`)

- **Supported Pairs:** `en<->te`, `en<->hi`, `te<->hi` for scripts, documentary narration, subtitles, captions, thumbnail text, and voiceover scripts.
- **Preservation Guarantees:** Extracts and verifies numbers (`42%`) and citations (`[1]`, URLs) (`extractPreservedTokens`), applies exact brand glossary & pronunciation terms (`applyGlossaryTerms`), maintains independent `LocalizedTranslationVersion` snapshots without overwriting original scripts, and requires explicit user review (`approveTranslationVersion`).
- **Local Verification:** Deterministic mock/glossary/approval unit checks pass; Ollama inference blocked by host memory allocation limit.
