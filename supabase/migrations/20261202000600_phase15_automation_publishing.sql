-- ============================================================================
-- Phase 15 Additive Migration: Advanced Intelligent Automation, Content Factory,
-- Workflow Executions, PKCE Social Vault, Multiplatform Drafts, Webhook Receipts
-- & Engagement Inbox (DRAFT ONLY — never run on production DB without approval)
-- ============================================================================

-- 1. Content Factories (editable configs; auto_generate = false)
CREATE TABLE IF NOT EXISTS public.content_factories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  niche TEXT NOT NULL,
  languages TEXT[] NOT NULL DEFAULT ARRAY['en', 'te', 'hi'],
  episode_count INTEGER NOT NULL DEFAULT 10 CHECK (episode_count BETWEEN 1 AND 30),
  execution_mode TEXT NOT NULL DEFAULT 'assisted' CHECK (execution_mode IN ('manual', 'assisted', 'autopilot')),
  max_credits_per_episode INTEGER NOT NULL DEFAULT 6 CHECK (max_credits_per_episode >= 0),
  daily_spending_limit_usd NUMERIC(10, 2) NOT NULL DEFAULT 10.00,
  monthly_spending_limit_usd NUMERIC(10, 2) NOT NULL DEFAULT 100.00,
  emergency_paused BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Workflow Definitions & Durable Executions
CREATE TABLE IF NOT EXISTS public.workflow_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  nodes_json JSONB NOT NULL,
  max_budget_credits INTEGER NOT NULL DEFAULT 25 CHECK (max_budget_credits >= 0),
  execution_mode TEXT NOT NULL DEFAULT 'assisted' CHECK (execution_mode IN ('manual', 'assisted', 'autopilot')),
  autopilot_authorized_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.agent_task_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_execution_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_code TEXT NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  engine_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  max_budget_credits INTEGER NOT NULL DEFAULT 0,
  credits_used INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Connected Social Accounts (Tokens Stored Confidentially Server-Side Only)
CREATE TABLE IF NOT EXISTS public.connected_social_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('youtube', 'instagram', 'facebook', 'linkedin', 'tiktok', 'x')),
  channel_or_page_name TEXT NOT NULL,
  granted_scopes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'connected' CHECK (status IN ('connected', 'expired', 'disconnected')),
  token_expires_at TIMESTAMPTZ,
  is_mock BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Approved Virtual Vault Resource Delivery Links (Never Exposes Full Private Vault)
CREATE TABLE IF NOT EXISTS public.vault_delivery_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delivery_slug TEXT NOT NULL UNIQUE,
  resource_title TEXT NOT NULL,
  approved_download_url TEXT NOT NULL,
  license_note TEXT NOT NULL,
  expires_at TIMESTAMPTZ,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Secure Webhook Event Receipts & Engagement Inbox
CREATE TABLE IF NOT EXISTS public.webhook_event_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  event_idempotency_key TEXT NOT NULL,
  matched_keyword TEXT,
  payload_sanitized JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.engagement_inbox_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  commenter_handle TEXT NOT NULL,
  sanitized_comment TEXT NOT NULL,
  injection_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  draft_reply TEXT NOT NULL,
  delivery_channel TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'approved', 'rejected', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.content_factories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_task_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connected_social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_delivery_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_event_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_inbox_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages content_factories" ON public.content_factories FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner manages workflow_definitions" ON public.workflow_definitions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner reads agent_task_runs" ON public.agent_task_runs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Owner reads connected_social_accounts" ON public.connected_social_accounts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Owner manages vault_delivery_links" ON public.vault_delivery_links FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Public resolves active vault_delivery_links" ON public.vault_delivery_links FOR SELECT TO anon, authenticated USING (revoked = FALSE AND (expires_at IS NULL OR expires_at > now()));
CREATE POLICY "Owner reads webhook_event_receipts" ON public.webhook_event_receipts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Owner manages engagement_inbox_items" ON public.engagement_inbox_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
