# CreatorFlowAI V2 — AI Agent Control Center Architecture (Screen 23)

**Status:** Implemented & Unit Tested (`PlanGate` Pro-tier active; unhidden from `HIDDEN_PATHS`)  
**Route:** `src/routes/_authenticated/agents.tsx`  
**Engine:** `src/lib/production/agent-control-center.ts` (reuses `src/lib/ai-agents.ts` and existing `src/lib/agents/` server ops boundaries)

## 25-Agent Registry Structure (`A01`–`A25`)
- **Planning & Research (5):** `A01 Trend Research`, `A02 Audience Insight`, `A03 Topic Ideation`, `A04 Content Research`, `A05 SEO & Keywords`
- **Script & Content (4):** `A06 Script Writer`, `A07 Storyboard`, `A08 Dialogue & Voice`, `A09 Content Optimization`
- **Media Generation (7):** `A10 Image Generation`, `A11 Character Generation`, `A12 Video Generation`, `A13 Voiceover (TTS)`, `A14 Music & SFX`, `A15 Subtitle & Caption`, `A16 Thumbnail`
- **Production & Publishing (5):** `A17 Video Editor`, `A18 Quality Check`, `A19 Brand & Template`, `A20 Publishing`, `A21 Analytics`
- **Management & Operations (4):** `A22 Series Automation`, `A23 Workflow Orchestration`, `A24 Cost & Resource`, `A25 System Monitor`

## Truthful Capability Status Labels
Each agent carries one of: `Deterministic verified`, `Mock AI verified`, `Contract implemented`, `Operational within limits`, `Planned`, or `Blocked`. Users can pause/enable individual agents cleanly and execute bounded `₹0` inspection runs with full audit logging.
