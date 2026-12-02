# CreatorFlowAI V2 — Backup, Recovery & Disaster Continuity Plan (§30)

## 1. Coverage Matrix & Limitations
| Asset / Data Class | Primary Store | Backup Mechanism & Frequency | Retention / Limitation |
|---|---|---|---|
| **Source Code & Migrations** | Local Git (`feature/creatorflowai-v2`, `main`) | Local commits before every phase (`b32c5b5` -> Phase 10 commit) + optional remote backup when approved | **Always export `.env.local` securely separately** (never committed) |
| **PostgreSQL Schema & Records** | Supabase Postgres (`xjqbhktzhhivbpgnqwgm`) | Supabase automated daily backups (Free/Pro tier dependent) + manual `pg_dump` schema/data snapshot prior to migration apply | Verify current Supabase plan supports Point-in-Time Recovery (PITR) before commercial launch; **Postgres dumps do NOT cover Object Storage files** |
| **Media & Render Buckets** | Supabase Storage (`renders`, private user buckets) | Cross-region bucket sync / periodic R2 or S3 object replication script before public scale | Must be backed up independently of PostgreSQL backups |
| **Secrets & Credentials** | Password manager / Vercel encrypted env + `.env.local` | Encrypted offline vault (KeePass / 1Password) | Never store unencrypted keys in docs or zips |

## 2. Recovery & Rollback Procedures
- **Application Rollback (Vercel):** Promote previous verified immutable deployment via Vercel Dashboard -> Deployments -> Instant Rollback (zero git history rewrite).
- **Database Migration Rollback:** Every Phase 03–09 migration includes additive/idempotent DDL (`IF NOT EXISTS`) and embedded rollback SQL comments in `20261202000100_phase03_production_foundation.sql`. Always snapshot Postgres prior to running `supabase db push` in production.
- **Worker Failure Recovery:** `ProductionJobQueue` & `generation_jobs` track stale worker leases (`worker_lease_expires_at`); unresponsive render containers automatically release stale claims after lease expiry without double-charging credits (`reserve_credits` idempotency).
