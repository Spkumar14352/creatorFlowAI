-- ============================================================================
-- Phase 03 Additive Production Foundation & Hardening Migration (DRAFT ONLY)
--
-- IMPORTANT: NOT executed automatically against production. Apply only after
-- owner approval in an isolated staging/local database first.
--
-- Design goals:
--   1. Reuse existing tables (`generation_jobs`, `render_jobs`,
--      `generated_assets`, `raw_video_outputs`, `narration_versions`,
--      `subtitle_versions`, `final_video_exports`, `credit_ledger`).
--   2. Add only missing orchestration columns/tables (`production_workflows`,
--      `production_workflow_steps`, `approval_records`).
--   3. Harden Risk R-01 (`profiles` protected columns trigger), Risk R-02
--      (`subscriptions` direct client write restriction), and `generation_jobs`
--      lease/idempotency integrity.
-- ============================================================================

-- 1. Extend existing `generation_jobs` with Engine Router + lease recovery metadata
ALTER TABLE IF EXISTS public.generation_jobs
  ADD COLUMN IF NOT EXISTS engine_id TEXT,
  ADD COLUMN IF NOT EXISTS model_id TEXT,
  ADD COLUMN IF NOT EXISTS workspace_id UUID,
  ADD COLUMN IF NOT EXISTS scene_id UUID,
  ADD COLUMN IF NOT EXISTS priority INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS max_retries INTEGER NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS worker_lease_owner TEXT,
  ADD COLUMN IF NOT EXISTS worker_lease_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS estimated_provider_usd NUMERIC(10, 6),
  ADD COLUMN IF NOT EXISTS actual_provider_usd NUMERIC(10, 6),
  ADD COLUMN IF NOT EXISTS uncertain_completion BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_generation_jobs_queue_claim
  ON public.generation_jobs (status, priority DESC, created_at ASC)
  WHERE status IN ('queued', 'processing');

CREATE INDEX IF NOT EXISTS idx_generation_jobs_stale_leases
  ON public.generation_jobs (worker_lease_expires_at)
  WHERE status = 'processing' AND worker_lease_expires_at IS NOT NULL;

-- 2. Extend existing `generated_assets` with lineage, media dimensions & reference protection
ALTER TABLE IF EXISTS public.generated_assets
  ADD COLUMN IF NOT EXISTS workspace_id UUID,
  ADD COLUMN IF NOT EXISTS mime_type TEXT,
  ADD COLUMN IF NOT EXISTS byte_size BIGINT,
  ADD COLUMN IF NOT EXISTS width INTEGER,
  ADD COLUMN IF NOT EXISTS height INTEGER,
  ADD COLUMN IF NOT EXISTS duration_sec NUMERIC(10, 3),
  ADD COLUMN IF NOT EXISTS fps NUMERIC(6, 2),
  ADD COLUMN IF NOT EXISTS engine_id TEXT,
  ADD COLUMN IF NOT EXISTS model_id TEXT,
  ADD COLUMN IF NOT EXISTS license_info TEXT,
  ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS parent_asset_ids UUID[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS is_original_source BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_generated_assets_project_type
  ON public.generated_assets (project_id, asset_type, created_at DESC);

-- 3. Workflow orchestration & human approval tables (additive)
CREATE TABLE IF NOT EXISTS public.production_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  production_mode TEXT NOT NULL DEFAULT 'smart_hybrid' CHECK (production_mode IN ('native', 'smart_hybrid', 'premium_api')),
  quality_strategy TEXT NOT NULL DEFAULT 'economy' CHECK (quality_strategy IN ('economy', 'hybrid_pro', 'full_cinematic')),
  language TEXT NOT NULL DEFAULT 'en',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'running', 'paused', 'awaiting_approval', 'completed', 'failed', 'cancelled')),
  raw_visual_master_id UUID REFERENCES public.raw_video_outputs(id) ON DELETE SET NULL,
  max_budget_credits INTEGER,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.production_workflow_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID NOT NULL REFERENCES public.production_workflows(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  step_key TEXT NOT NULL,
  capability TEXT NOT NULL,
  engine_id TEXT NOT NULL,
  dependencies TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ready', 'running', 'awaiting_approval', 'completed', 'failed', 'skipped', 'cancelled')),
  requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
  optional BOOLEAN NOT NULL DEFAULT FALSE,
  estimated_credits INTEGER NOT NULL DEFAULT 0,
  reused_asset_id UUID,
  output_asset_ids UUID[] NOT NULL DEFAULT '{}',
  error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workflow_id, step_key)
);

CREATE TABLE IF NOT EXISTS public.approval_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workflow_id UUID REFERENCES public.production_workflows(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  checkpoint_type TEXT NOT NULL,
  target_version_hash TEXT NOT NULL,
  approved BOOLEAN NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.production_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approval_records ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'production_workflows' AND policyname = 'workflows_owner_all') THEN
    CREATE POLICY workflows_owner_all ON public.production_workflows
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'production_workflow_steps' AND policyname = 'workflow_steps_owner_all') THEN
    CREATE POLICY workflow_steps_owner_all ON public.production_workflow_steps
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'approval_records' AND policyname = 'approvals_owner_select_insert') THEN
    CREATE POLICY approvals_owner_select_insert ON public.approval_records
      FOR SELECT USING (auth.uid() = user_id);
    CREATE POLICY approvals_owner_insert ON public.approval_records
      FOR INSERT WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- 4. Security Hardening (Risk R-01 & R-02): prevent client self-elevation of credits/plans/admin flags
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    IF NEW.user_credits IS DISTINCT FROM OLD.user_credits
      OR NEW.lifetime_credits IS DISTINCT FROM OLD.lifetime_credits
      OR NEW.is_admin IS DISTINCT FROM OLD.is_admin
      OR NEW.role IS DISTINCT FROM OLD.role
    THEN
      RAISE EXCEPTION 'protected_profile_columns_require_server_role';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_sensitive_columns();

DROP POLICY IF EXISTS "Users insert own subscription" ON public.subscriptions;
DROP POLICY IF EXISTS "Users update own subscription" ON public.subscriptions;

-- Rollback instructions:
--   DROP POLICY IF EXISTS "workflows_owner_all" ON public.production_workflows;
--   DROP TABLE IF EXISTS public.approval_records, public.production_workflow_steps, public.production_workflows;
--   DROP TRIGGER IF EXISTS trg_guard_profile_sensitive_columns ON public.profiles;
--   DROP FUNCTION IF EXISTS public.guard_profile_sensitive_columns();
