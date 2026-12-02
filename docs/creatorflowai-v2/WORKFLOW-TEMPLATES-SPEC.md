# CreatorFlowAI V2 — Workflow Templates Specification (Workflows A–J)

**Status:** Implemented & Validated (`tests/phase07/phase07-ecosystem.test.ts`)  
**Engine:** `src/lib/production/flow-automation-v2.ts` (extends `src/lib/production/workflow-orchestrator.ts`)

## Prebuilt Workflow Templates
| Code | Workflow Name | Trigger | Budget Limit | Approval Gates |
|---|---|---|---|---|
| A | Idea/Keyword → Research → Script → Approval → Production | `manual` | 25 cr | `script`, `produce` |
| B | Script → Storyboard → Scenes → Voice → Subtitles → Render → Approval → Schedule | `manual` | 35 cr | `script`, `render`, `schedule` |
| C | 10 Vault Resources → 10-Episode Content Series Plan | `vault_collection_ready` | 10 cr | `series_plan` |
| D | 1 Topic → Content Factory Multi-Output | `master_render_completed` | 20 cr | `long_script`, `thumbnail` |
| E | Visual Master → English/Telugu/Hindi Localization Branch | `master_render_completed` | 15 cr | `translate`, `mux` |
| F | Short Form High-Speed Pipeline | `manual` | 12 cr | `hook`, `export` |
| G | Documentary Research → Evidence Timeline | `manual` | 30 cr | `chapters`, `timeline` |
| H | Thumbnail & Title A/B Experiment Prep | `manual` | 5 cr | `thumbs` |
| I | Comment Keyword (`TOOLS`) → Curated Vault Resource Delivery | `comment_keyword_matched` | 2 cr | `deliver` |
| J | Series Schedule → Notification & Publishing Checklist | `scheduled_series_tick` | 5 cr | `notify` |

## DAG Safety Validator (`validateWorkflowDefinition`)
- Rejects empty node sets, duplicate `nodeId`s, unknown dependencies, self-dependencies, cyclic graphs, and workflows exceeding `maxAllowedBudgetCredits`.
