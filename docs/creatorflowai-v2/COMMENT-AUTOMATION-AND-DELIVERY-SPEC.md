# CreatorFlowAI V2 — Comment Keyword Resource Delivery Specification

**Status:** Mock Sandbox Verified (`Scenario F`, 0 outbound API calls)  
**Engine:** `src/lib/production/comment-automation.ts`  
**UI Surface:** `Comment Delivery` tab in `src/routes/_authenticated/series.tsx`

## Platform Capability Matrix
| Platform | Comment Trigger | Delivery Channel | Current Local Mode |
|---|---|---|---|
| Instagram | Supported | `dm_plus_reply` | Mock sandbox (`outboundApiCalled: false`) |
| Facebook | Supported | `dm_plus_reply` | Mock sandbox (`outboundApiCalled: false`) |
| YouTube | Supported | `public_reply_only` (API forbids automated DMs) | Mock sandbox (`outboundApiCalled: false`) |
| LinkedIn | Supported | `public_reply_only` | Mock sandbox (`outboundApiCalled: false`) |
| X / TikTok | Unsupported in standard scope | `mock_sandbox_only` | Mock sandbox (`outboundApiCalled: false`) |

## Operational & Safety Guarantees
- **Idempotency Deduplication:** Duplicate webhook payloads carrying the same `eventIdempotencyKey` return `duplicate_ignored`.
- **Rate Limits, Cooldowns & Opt-Outs:** Enforces per-rule hourly ceiling (`rateLimitPerHour`), per-recipient cooldown (`cooldownMinutes`), and immediate `opted_out` suppression.
- **Human Approval Option:** Rules with `requiresApproval: true` halt at `queued_approval` until reviewed.
