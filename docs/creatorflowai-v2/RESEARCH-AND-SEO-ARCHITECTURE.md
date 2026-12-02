# CreatorFlowAI V2 — Research & SEO Studio Architecture (Screen 16)

**Status:** Implemented (Offline / Vault Studio verified at ₹0 external spend; live AI endpoint preserved)  
**Route:** `src/routes/_authenticated/research.tsx`  
**Engine:** `src/lib/production/research-seo-engine.ts` + `src/lib/production/flow-research.ts`  
**Legacy Compatibility:** Reuses `src/lib/seo-package.functions.ts` and `src/lib/publish-kit.functions.ts` without duplicating backend logic.

## Core Design & Honesty Safeguards
1. **Strict Provenance & Metric Honesty:**
   - Keyword items explicitly mark `metricStatus: "unavailable"` (`monthlyVolume: null`, `competitionLevel: "unknown"`) with `aiSuggestion: true` whenever no verified keyword API is connected.
   - Structural SEO scores are explicitly labeled `status: "heuristic_structure_check"` with a disclaimer clarifying they validate metadata completeness only, not real Google/YouTube ranking probability.
2. **Multilingual Support (`en` / `te` / `hi`):**
   - Localized query/title blueprints in Telugu (`తెలుగులో`), Hindi (`हिंदी में`), and English.
3. **Virtual Vault Integration:**
   - One-click **Save to Virtual Vault** persists normalized research briefs with deduplication hash checks.
