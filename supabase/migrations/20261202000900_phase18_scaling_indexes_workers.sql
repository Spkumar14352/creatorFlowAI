-- ============================================================================
-- Phase 18 Additive Migration: Infrastructure Scaling Composite Indexes,
-- Distributed Worker Registry, Emergency Operational Controls & Alert Events
--
-- IMPORTANT: DRAFT ONLY — never applied to live production automatically.
-- Apply only after owner review & backup verification in isolated staging first.
-- Depends on: baseline `auth.users`, `public.is_admin(uuid)`, Phase 03/09/17 tables.
-- ============================================================================

-- 1. High-Scale Composite Indexes (Additive, IF NOT EXISTS)
CREATE INDEX IF NOT EXISTS idx_generation_jobs_workspace_status_created
  ON public.generation_jobs (workspace_id, status, created_at ASC)
  WHERE status IN ('queued', 'processing');

CREATE INDEX IF NOT EXISTS idx_credit_ledger_user_status_created
  ON public.credit_ledger (user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_org_memberships_user_status_org
  ON public.organization_memberships (user_id, status, org_id);

CREATE INDEX IF NOT EXISTS idx_project_tasks_org_status_deadline
  ON public.project_tasks (org_id, status, deadline_at ASC);

CREATE INDEX IF NOT EXISTS idx_usage_metering_provider_recon_created
  ON public.usage_metering_records (provider, reconciliation_status, created_at DESC);

-- 2. Distributed Worker Node Registry (`production_workers`)
CREATE TABLE IF NOT EXISTS public.production_workers (
  worker_id TEXT PRIMARY KEY,
  region TEXT NOT NULL DEFAULT 'local',
  specialization TEXT NOT NULL CHECK (
    specialization IN (
      'ffmpeg_cpu_render',
      'ai_api_orchestrator',
      'transcription_audio',
      'social_publish_webhook',
      'gpu_native_ai'
    )
  ),
  status TEXT NOT NULL DEFAULT 'online' CHECK (status IN ('online', 'busy', 'draining', 'offline', 'degraded')),
  max_concurrency INTEGER NOT NULL DEFAULT 2 CHECK (max_concurrency >= 1 AND max_concurrency <= 64),
  active_jobs INTEGER NOT NULL DEFAULT 0 CHECK (active_jobs >= 0),
  cpu_utilization_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  ram_utilization_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  disk_free_mb INTEGER NOT NULL DEFAULT 0,
  token_fingerprint TEXT NOT NULL,
  scoped_capabilities TEXT[] NOT NULL DEFAULT '{}',
  last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_production_workers_spec_status_hb
  ON public.production_workers (specialization, status, last_heartbeat_at DESC);

ALTER TABLE public.production_workers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read production workers" ON public.production_workers;
CREATE POLICY "Admins read production workers"
  ON public.production_workers
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Service role manages production workers" ON public.production_workers;
CREATE POLICY "Service role manages production workers"
  ON public.production_workers
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 3. Emergency Operational Control Switches (`platform_emergency_controls`)
-- Non-destructive controls: pause NEW chargeable jobs/renders/workflows/publishing only;
-- in-flight reservation settlement/refunds remain undisturbed and wallet balances untouched.
CREATE TABLE IF NOT EXISTS public.platform_emergency_controls (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pause_new_chargeable_generations BOOLEAN NOT NULL DEFAULT FALSE,
  pause_automated_workflows BOOLEAN NOT NULL DEFAULT FALSE,
  pause_heavy_video_renders BOOLEAN NOT NULL DEFAULT FALSE,
  pause_external_publishing BOOLEAN NOT NULL DEFAULT FALSE,
  disabled_providers TEXT[] NOT NULL DEFAULT '{}',
  disabled_models TEXT[] NOT NULL DEFAULT '{}',
  reason TEXT NOT NULL DEFAULT 'Initial Phase 18 safe baseline',
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.platform_emergency_controls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage emergency controls" ON public.platform_emergency_controls;
CREATE POLICY "Admins manage emergency controls"
  ON public.platform_emergency_controls
  FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Service role reads emergency controls" ON public.platform_emergency_controls;
CREATE POLICY "Service role reads emergency controls"
  ON public.platform_emergency_controls
  FOR SELECT
  TO service_role
  USING (true);

-- 4. Deduplicated Operational Alert Events (`ops_alert_events`)
CREATE TABLE IF NOT EXISTS public.ops_alert_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_key TEXT NOT NULL UNIQUE,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  source TEXT NOT NULL,
  message TEXT NOT NULL,
  occurrence_count INTEGER NOT NULL DEFAULT 1,
  suppressed_duplicates INTEGER NOT NULL DEFAULT 0,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_emitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

ALTER TABLE public.ops_alert_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage ops alert events" ON public.ops_alert_events;
CREATE POLICY "Admins manage ops alert events"
  ON public.ops_alert_events
  FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- ============================================================================
-- ROLLBACK SCRIPT (Commented — execute manually if reverting Phase 18 draft)
-- ============================================================================
-- DROP TABLE IF EXISTS public.ops_alert_events;
-- DROP TABLE IF EXISTS public.platform_emergency_controls;
-- DROP TABLE IF EXISTS public.production_workers;
-- DROP INDEX IF EXISTS public.idx_usage_metering_provider_recon_created;
-- DROP INDEX IF EXISTS public.idx_project_tasks_org_status_deadline;
-- DROP INDEX IF EXISTS public.idx_org_memberships_user_status_org;
-- DROP INDEX IF EXISTS public.idx_credit_ledger_user_status_created;
-- DROP INDEX IF EXISTS public.idx_generation_jobs_workspace_status_created;
