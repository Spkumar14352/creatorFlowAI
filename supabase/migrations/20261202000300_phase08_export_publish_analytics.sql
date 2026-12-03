-- ============================================================================
-- Phase 08 Additive Migration: Export Packages, Approval-Locked Publishing Jobs
-- & Analytics Snapshots (DRAFT ONLY — NOT executed against production DB)
--
-- Reuses existing tables:
--   `generation_jobs`, `render_jobs`, `final_video_exports`, `approval_records`,
--   `platform_connections`, `scheduled_posts`, `analytics_events`, `usage_history`.
-- ============================================================================

-- 1. Extend `scheduled_posts` with exact-version approval hashes & timezone metadata
ALTER TABLE IF EXISTS public.scheduled_posts
  ADD COLUMN IF NOT EXISTS approval_record_id UUID,
  ADD COLUMN IF NOT EXISTS exact_approval_hash TEXT,
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC',
  ADD COLUMN IF NOT EXISTS scheduling_mode TEXT NOT NULL DEFAULT 'platform_native' CHECK (scheduling_mode IN ('platform_native', 'creatorflow_managed', 'manual_reminder')),
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS uncertain_publish BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_scheduled_posts_user_idempotency
  ON public.scheduled_posts (user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 2. Ready-to-Publish Export Packages & Bulk Manifests
CREATE TABLE IF NOT EXISTS public.export_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  composition_version INTEGER NOT NULL DEFAULT 1,
  output_name TEXT NOT NULL,
  export_format TEXT NOT NULL CHECK (export_format IN ('mp4', 'png', 'jpeg', 'webp', 'wav', 'mp3', 'pdf', 'srt', 'vtt', 'ass', 'zip', 'json')),
  resolution TEXT,
  aspect_ratio TEXT,
  fps INTEGER,
  language TEXT NOT NULL DEFAULT 'en',
  storage_path TEXT,
  byte_size BIGINT NOT NULL DEFAULT 0,
  duration_sec NUMERIC(10, 3),
  checksum_sha256 TEXT,
  validation_status TEXT NOT NULL DEFAULT 'pending' CHECK (validation_status IN ('pending', 'verified', 'failed')),
  package_manifest JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Durable Publishing Jobs & Outcomes
CREATE TABLE IF NOT EXISTS public.publishing_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_post_id UUID REFERENCES public.scheduled_posts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  connection_id UUID REFERENCES public.platform_connections(id) ON DELETE SET NULL,
  exact_approval_hash TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'uploading', 'confirming', 'published', 'simulated_published', 'failed', 'cancelled', 'reconciliation_required')),
  external_post_id TEXT,
  external_post_url TEXT,
  error_message TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);

-- 4. Normalized Platform & Production Analytics Snapshots
CREATE TABLE IF NOT EXISTS public.analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  content_ref_id TEXT,
  series_id UUID,
  language TEXT,
  data_source TEXT NOT NULL DEFAULT 'mock_fixture' CHECK (data_source IN ('live_api', 'mock_fixture', 'internal_production')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_analytics_snapshots_user_period
  ON public.analytics_snapshots (user_id, platform, period_end DESC);

-- Enable RLS & least-privilege owner policies
ALTER TABLE public.export_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.publishing_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_snapshots ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['export_packages', 'publishing_jobs', 'analytics_snapshots']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS owner_all ON public.%I;', tbl);
    EXECUTE format(
      'CREATE POLICY owner_all ON public.%I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl
    );
  END LOOP;
END $$;
