-- ============================================================================
-- Phase 07 Additive Migration: Virtual Vault, Content Series, Workflows,
-- Comment Automation Rules & Notifications (DRAFT ONLY)
--
-- IMPORTANT: NOT executed automatically against production. Apply only after
-- owner verification against an isolated local/staging Supabase database.
--
-- Reuses existing tables:
--   `asset_library`, `generated_assets`, `templates`, `brand_kits`,
--   `research_reports`, `generation_jobs`, `production_workflows`,
--   `approval_records`, `scheduled_posts`.
-- ============================================================================

-- 1. Extend existing `asset_library` with Media Library DAM metadata
ALTER TABLE IF EXISTS public.asset_library
  ADD COLUMN IF NOT EXISTS folder_name TEXT NOT NULL DEFAULT 'Unsorted',
  ADD COLUMN IF NOT EXISTS content_hash TEXT,
  ADD COLUMN IF NOT EXISTS source_project_id UUID,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_asset_library_user_hash
  ON public.asset_library (user_id, content_hash)
  WHERE content_hash IS NOT NULL AND deleted_at IS NULL;

-- 2. Extend existing `brand_kits` with multilingual EN/TE/HI voice defaults
ALTER TABLE IF EXISTS public.brand_kits
  ADD COLUMN IF NOT EXISTS voice_language_defaults JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 3. Virtual Vault Collections & Resources
CREATE TABLE IF NOT EXISTS public.vault_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  color TEXT DEFAULT '#7C3AED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vault_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  collection_id UUID REFERENCES public.vault_collections(id) ON DELETE SET NULL,
  resource_type TEXT NOT NULL CHECK (
    resource_type IN (
      'web_url', 'ai_tool', 'github_repo', 'pdf_document', 'note',
      'prompt_template', 'research_brief', 'script_snippet', 'brand_reference', 'media_reference'
    )
  ),
  title TEXT NOT NULL,
  url TEXT,
  source_domain TEXT,
  repo_metadata JSONB,
  summary TEXT,
  notes TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  tags TEXT[] NOT NULL DEFAULT '{}',
  content_hash TEXT,
  trust_label TEXT NOT NULL DEFAULT 'unverified_external',
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  used_in_series_ids UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vault_resources_user_type
  ON public.vault_resources (user_id, resource_type, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vault_resources_user_hash
  ON public.vault_resources (user_id, content_hash)
  WHERE content_hash IS NOT NULL;

-- 4. Content Series & Episodes
CREATE TABLE IF NOT EXISTS public.content_series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  niche TEXT,
  platform TEXT NOT NULL DEFAULT 'youtube',
  language TEXT NOT NULL DEFAULT 'te',
  automation_mode TEXT NOT NULL DEFAULT 'assisted' CHECK (automation_mode IN ('manual', 'assisted', 'autopilot')),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  cadence_rule TEXT NOT NULL DEFAULT 'every_2_days',
  preferred_time_hhmm TEXT NOT NULL DEFAULT '10:00',
  max_credits_per_episode INTEGER NOT NULL DEFAULT 25,
  max_daily_credits INTEGER NOT NULL DEFAULT 60,
  max_monthly_credits INTEGER NOT NULL DEFAULT 400,
  max_series_budget INTEGER NOT NULL DEFAULT 500,
  spent_credits INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'paused', 'paused_budget', 'completed')),
  brand_kit_id UUID REFERENCES public.brand_kits(id) ON DELETE SET NULL,
  template_id UUID REFERENCES public.templates(id) ON DELETE SET NULL,
  require_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.series_episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id UUID NOT NULL REFERENCES public.content_series(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  episode_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'te',
  vault_resource_id UUID REFERENCES public.vault_resources(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  workflow_id TEXT,
  stage TEXT NOT NULL DEFAULT 'planned' CHECK (
    stage IN ('planned', 'researching', 'script_ready', 'producing', 'pending_approval', 'approved', 'scheduled', 'published', 'paused', 'failed')
  ),
  approved_artifact_hash TEXT,
  scheduled_for_utc TIMESTAMPTZ,
  credits_spent INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (series_id, episode_number)
);

-- 5. Workflow Templates & Agent Execution Audits
CREATE TABLE IF NOT EXISTS public.workflow_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  template_code TEXT NOT NULL,
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  graph_definition JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  max_budget_credits INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Comment Keyword Resource Delivery Automation (Mocked & Live Capability-Gated)
CREATE TABLE IF NOT EXISTS public.comment_automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  series_id UUID REFERENCES public.content_series(id) ON DELETE SET NULL,
  platform TEXT NOT NULL CHECK (platform IN ('instagram', 'facebook', 'youtube', 'linkedin', 'x', 'tiktok')),
  keyword TEXT NOT NULL,
  vault_collection_id UUID REFERENCES public.vault_collections(id) ON DELETE SET NULL,
  vault_resource_id UUID REFERENCES public.vault_resources(id) ON DELETE SET NULL,
  reply_template TEXT NOT NULL,
  requires_approval BOOLEAN NOT NULL DEFAULT TRUE,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  rate_limit_per_hour INTEGER NOT NULL DEFAULT 30,
  cooldown_minutes INTEGER NOT NULL DEFAULT 1440,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.comment_delivery_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rule_id UUID NOT NULL REFERENCES public.comment_automation_rules(id) ON DELETE CASCADE,
  event_idempotency_key TEXT NOT NULL,
  platform TEXT NOT NULL,
  commenter_handle TEXT NOT NULL,
  delivery_channel TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('simulated_sent', 'queued_approval', 'rate_limited', 'opted_out', 'blocked_capability', 'sent', 'failed')),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_idempotency_key)
);

-- 7. Shell Notifications (Workflows, Approvals, Budgets, Credits)
CREATE TABLE IF NOT EXISTS public.user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('approval', 'workflow', 'series', 'budget', 'agent', 'system')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_path TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS & least-privilege owner policies on all Phase 07 tables
ALTER TABLE public.vault_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series_episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_delivery_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'vault_collections',
    'vault_resources',
    'content_series',
    'series_episodes',
    'workflow_templates',
    'comment_automation_rules',
    'comment_delivery_logs',
    'user_notifications'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS owner_all ON public.%I;', tbl);
    EXECUTE format(
      'CREATE POLICY owner_all ON public.%I FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);',
      tbl
    );
  END LOOP;
END $$;
