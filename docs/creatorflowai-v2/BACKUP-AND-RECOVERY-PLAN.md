# CreatorFlowAI V2 — Backup, Recovery & Disaster Continuity Plan (Stage 12B)

## 1. Coverage Matrix & Limitations

| Asset / Data Class | Primary Store | Backup Mechanism & Frequency | Retention / Limitation |
|---|---|---|---|
| **Source Code & Migrations** | Local Git (`feature/creatorflowai-v2`, `main`) | Local commits after every phase (`b32c5b5` -> `bb0fdb2` -> `aa5f5b6` -> Stage 12A/12B local commit) | **Always back up `.env.local` separately** (never committed; excluded in `.vercelignore`) |
| **PostgreSQL Schema & Records** | Supabase Postgres (`xjqbhktzhhivbpgnqwgm`) | Manual `pg_dump` before applying `20261202000100..0400` + Supabase daily automated backups | **Verify Supabase Pro PITR** before commercial paid launch (Free tier lacks PITR) |
| **Media & Render Buckets** | Supabase Storage (`renders`, private buckets) | Periodic cross-region R2/S3 bucket sync script required before scale | Postgres dumps **do NOT include** Storage object binaries |
| **Secrets & Keys** | Vercel Encrypted Env + `.env.local` | Encrypted offline vault (KeePass / 1Password) | Zero secrets allowed in docs, builds, or logs |

## 2. Recovery & Rollback Drills

1. **Application Rollback (Vercel):** Vercel Dashboard -> Deployments -> Promote previous verified build (`< 60s`). Never rewrite pushed Git history (`AGENTS.md`).
2. **Pre-Migration Database Restore Protocol (Before Stage 12C DB Push):** Run `pg_dump --schema-only` & `pg_dump --data-only` backup, test restore cleanly against scratch schema, then execute `supabase/migrations/20261202000100..0400` (`IF NOT EXISTS` additive DDL).
3. **Worker Crash Recovery:** `ProductionJobQueue` automatically releases expired `worker_lease_expires_at` jobs and triggers idempotent `refund_credits`.
