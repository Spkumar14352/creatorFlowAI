# CreatorFlowAI V2 — Pricing & Entitlement Register

**Source of Truth:** [`src/lib/constants.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/constants.ts) (`PLANS`, `CREDIT_PACKS`) and [`src/lib/model-catalog.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/model-catalog.ts) (`CREDIT_FLOOR_USD = 0.0108`, `MARKUP = 2.0`).

> **Phase 09 Lock Status:** All existing plan prices, included credit allocations, pack USD totals, and conversion margins are **preserved unchanged**.

## 1. Active Subscription & Lifetime Plans (`PLANS`)
| Plan ID | Name | Listed Price | Type | Monthly / Included Credits |
|---|---|---|---|---|
| `free` | Free | `$0` forever | `free` | `50` signup credits (`0/mo`) |
| `starter` | Starter | `$9` / month | `monthly` | `300 / mo` |
| `creator` | Creator | `$19` / month | `monthly` | `1,000 / mo` |
| `pro` | Pro | `$39` / month | `monthly` | `3,000 / mo` |
| `team` | Team | Custom | `enterprise` | Custom credit pool (sales contact) |
| `starter_life` | Starter Lifetime | `$35` one-time | `lifetime` | `500` one-time |
| `creator_life` | Creator Lifetime | `$79` one-time | `lifetime` | `1,500` one-time |
| `pro_life` | Pro Lifetime | `$149` one-time | `lifetime` | `5,000` one-time |

## 2. Active Credit Top-Up Packs (`CREDIT_PACKS`)
| Pack ID | Label | Credits | Price (USD) | Bonus |
|---|---|---|---|---|
| `pack_250` | Starter Pack | `250` | `$7` | — |
| `pack_500` | Creator Pack | `500` | `$12` | — |
| `pack_1000` | Pro Pack | `1,000` | `$20` | — |
| `pack_2500` | Studio Pack | `2,500` | `$45` | `+10%` |
| `pack_5000` | Mega Pack | `5,000` | `$79` | `+20%` |
