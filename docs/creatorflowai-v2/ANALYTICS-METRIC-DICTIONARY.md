# CreatorFlowAI V2 — Analytics Metric Dictionary

| Metric | Unit | Source / Provenance | Missing-Data Behavior |
|---|---|---|---|
| `views`, `watchTimeMinutes`, `engagementRatePercent` | `count`, `minutes`, `percent` | Platform Analytics API or `sample_fixture_demo` | Displays `"Unavailable"` (`null`) when platform/OAuth unsupported (e.g. LinkedIn member video views) |
| `creditsConsumed` | `credits` | `usage_history` + `generation_jobs` (`internal_production`) | Verified internal accounting sum |
| `completedJobs`, `failedJobs`, `retriedJobs` | `count` | `generation_jobs` (`internal_production`) | Exact persisted job status counts |
| `actualExternalProviderUsd` | `usd` | Server settlement / usage logs (`internal_production`) | Separated cleanly from customer credit charges |
| `visualMastersReusedCount` | `count` | `export_packages` / `generated_assets` | Tracks multi-language/channel visual reuse savings |
| `deltaPercent` | `percent` | `(current - previous) / previous * 100` | `"N/A (no prior baseline)"` when `previous <= 0` |
