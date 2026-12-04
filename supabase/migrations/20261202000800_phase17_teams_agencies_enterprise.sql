-- ============================================================================
-- Phase 17 Additive Migration: Multi-Tenant Workspaces, Organizations,
-- Memberships, 12-Role RBAC, Invitations, Agency Clients, Brand Versions,
-- Tasks, Revisions, Comments, Client Approval Portal, Multi-Stage Approvals,
-- Shared Org Wallets, Budget Allocations & Immutable Org Audit Logs
--
-- IMPORTANT: DRAFT ONLY — never applied to production without explicit owner review.
-- Preserves all existing personal creator accounts, projects, media, & credits.
-- Depends on baseline auth.users, public.profiles, public.projects,
-- public.brand_kits, public.is_admin(uuid), public.tg_set_updated_at().
-- ============================================================================

-- 1. Organizations & Workspaces (4 Types: personal, team, agency, organization)
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  logo_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  default_language TEXT NOT NULL DEFAULT 'en' CHECK (default_language IN ('en', 'te', 'hi')),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  billing_contact_email TEXT,
  authorized_seats INTEGER NOT NULL DEFAULT 10 CHECK (authorized_seats >= 1),
  monthly_budget_credits INTEGER NOT NULL DEFAULT 5000 CHECK (monthly_budget_credits >= 0),
  white_label_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  workspace_type TEXT NOT NULL CHECK (workspace_type IN ('personal', 'team', 'agency', 'organization')),
  name TEXT NOT NULL,
  logo_url TEXT,
  client_id UUID,
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE NULLS NOT DISTINCT (owner_user_id, workspace_type) -- At most 1 personal workspace per user when org_id IS NULL handled below
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_workspaces_one_personal_per_user
  ON public.workspaces (owner_user_id)
  WHERE workspace_type = 'personal' AND org_id IS NULL;

-- 2. Agency Clients
CREATE TABLE IF NOT EXISTS public.agency_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  logo_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  project_manager_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_budget_credits INTEGER NOT NULL DEFAULT 0 CHECK (approved_budget_credits >= 0),
  approval_required BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Memberships & 12 Roles (Strict Unique Org Membership)
CREATE TABLE IF NOT EXISTS public.organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (
    role IN (
      'org_owner', 'org_admin', 'finance_manager', 'project_manager',
      'content_strategist', 'scriptwriter', 'designer', 'video_editor',
      'reviewer', 'publishing_manager', 'viewer', 'external_client'
    )
  ),
  assigned_workspace_ids UUID[] NOT NULL DEFAULT '{}',
  assigned_client_ids UUID[] NOT NULL DEFAULT '{}',
  assigned_project_ids UUID[] NOT NULL DEFAULT '{}',
  member_daily_credit_limit INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'removed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, user_id)
);

CREATE OR REPLACE FUNCTION public.prevent_last_org_owner_removal()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  remaining INTEGER;
BEGIN
  IF (TG_OP = 'DELETE' AND OLD.role = 'org_owner' AND OLD.status = 'active')
     OR (TG_OP = 'UPDATE' AND OLD.role = 'org_owner' AND OLD.status = 'active' AND (NEW.role <> 'org_owner' OR NEW.status <> 'active')) THEN
    SELECT COUNT(*) INTO remaining
      FROM public.organization_memberships
      WHERE org_id = OLD.org_id AND role = 'org_owner' AND status = 'active' AND id <> OLD.id;
    IF remaining = 0 THEN
      RAISE EXCEPTION 'cannot_remove_or_demote_last_org_owner';
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_last_org_owner ON public.organization_memberships;
CREATE TRIGGER trg_protect_last_org_owner
  BEFORE UPDATE OR DELETE ON public.organization_memberships
  FOR EACH ROW EXECUTE FUNCTION public.prevent_last_org_owner_removal();

-- 4. Single-Use SHA-256 Token Invitations
CREATE TABLE IF NOT EXISTS public.team_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  assigned_client_ids UUID[] NOT NULL DEFAULT '{}',
  assigned_project_ids UUID[] NOT NULL DEFAULT '{}',
  token_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  invited_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Tasks, Collaborative Revisions, Comments, Client Review Links, Multi-Stage Approvals
CREATE TABLE IF NOT EXISTS public.project_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.agency_clients(id) ON DELETE SET NULL,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  assigned_member_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_agent_code TEXT,
  description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  deadline_at TIMESTAMPTZ,
  dependencies UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'in_review', 'completed', 'reopened')),
  completion_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collaborative_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  version INTEGER NOT NULL,
  author_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  content_snapshot JSONB NOT NULL,
  content_hash TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, resource_id, version)
);

CREATE TABLE IF NOT EXISTS public.review_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.agency_clients(id) ON DELETE SET NULL,
  target_kind TEXT NOT NULL,
  target_location TEXT NOT NULL,
  artifact_version_hash TEXT NOT NULL,
  author_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  visibility TEXT NOT NULL DEFAULT 'internal_team' CHECK (visibility IN ('internal_team', 'client_visible')),
  body TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.client_review_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.agency_clients(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  artifact_id TEXT NOT NULL,
  artifact_version_hash TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  decision TEXT NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending', 'approved', 'changes_requested')),
  reviewer_name TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.multi_stage_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  artifact_id TEXT NOT NULL,
  artifact_version_hash TEXT NOT NULL,
  stage_kind TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'changes_requested', 'rejected', 'stale')),
  approver_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  destination TEXT,
  decided_at TIMESTAMPTZ,
  UNIQUE (project_id, artifact_id, stage_kind)
);

-- 6. Shared Organization Wallets, Budget Allocations & Immutable Audit Logs
CREATE TABLE IF NOT EXISTS public.organization_wallets (
  org_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  available_credits BIGINT NOT NULL DEFAULT 0 CHECK (available_credits >= 0),
  reserved_credits BIGINT NOT NULL DEFAULT 0 CHECK (reserved_credits >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_budget_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  scope_kind TEXT NOT NULL CHECK (scope_kind IN ('org', 'workspace', 'client', 'project', 'member', 'agent', 'workflow', 'daily', 'monthly')),
  scope_key TEXT NOT NULL,
  max_credits BIGINT NOT NULL CHECK (max_credits >= 0),
  spent_credits BIGINT NOT NULL DEFAULT 0 CHECK (spent_credits >= 0),
  UNIQUE (org_id, scope_kind, scope_key)
);

CREATE TABLE IF NOT EXISTS public.organization_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_user_id UUID NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  request_id TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('allowed', 'denied', 'failed')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.prevent_org_audit_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'organization_audit_logs is append-only; updates and deletes are prohibited.';
END;
$$;

DROP TRIGGER IF EXISTS trg_org_audit_immutable ON public.organization_audit_logs;
CREATE TRIGGER trg_org_audit_immutable
  BEFORE UPDATE OR DELETE ON public.organization_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_org_audit_mutation();

-- 7. Helper Membership Function & Row-Level Security
CREATE OR REPLACE FUNCTION public.is_org_member(_org_id UUID, _user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_memberships m
    JOIN public.organizations o ON o.id = m.org_id
    WHERE m.org_id = _org_id
      AND m.user_id = _user_id
      AND m.status = 'active'
      AND o.status = 'active'
  );
$$;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agency_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collaborative_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_review_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.multi_stage_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_budget_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read active organizations" ON public.organizations
  FOR SELECT USING (public.is_org_member(id, auth.uid()));
CREATE POLICY "Users read own or org workspaces" ON public.workspaces
  FOR SELECT USING ((workspace_type = 'personal' AND owner_user_id = auth.uid()) OR (org_id IS NOT NULL AND public.is_org_member(org_id, auth.uid())));
CREATE POLICY "Members read own org memberships" ON public.organization_memberships
  FOR SELECT USING (public.is_org_member(org_id, auth.uid()));
CREATE POLICY "Members read org clients" ON public.agency_clients
  FOR SELECT USING (public.is_org_member(org_id, auth.uid()));
CREATE POLICY "Members read org audit logs" ON public.organization_audit_logs
  FOR SELECT USING (public.is_org_member(org_id, auth.uid()));
CREATE POLICY "Members read org wallets" ON public.organization_wallets
  FOR SELECT USING (public.is_org_member(org_id, auth.uid()));
CREATE POLICY "Members read org tasks" ON public.project_tasks
  FOR SELECT USING (public.is_org_member(org_id, auth.uid()));

-- Note: Sensitive writes (invitations, wallet reserve/settle, role updates, review token creation)
-- execute strictly through service_role RPCs/server functions after permission validation.

-- 8. Optional Idempotent Personal Workspace Backfill Helper (NEVER runs automatically)
CREATE OR REPLACE FUNCTION public.backfill_personal_workspaces_idempotent()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  inserted_count INTEGER := 0;
BEGIN
  INSERT INTO public.workspaces (org_id, workspace_type, name, owner_user_id)
  SELECT NULL, 'personal', 'Personal Workspace', p.id
  FROM public.profiles p
  WHERE NOT EXISTS (
    SELECT 1 FROM public.workspaces w WHERE w.owner_user_id = p.id AND w.workspace_type = 'personal' AND w.org_id IS NULL
  );
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  RETURN inserted_count;
END;
$$;

-- Rollback block (manual review only):
-- DROP FUNCTION IF EXISTS public.backfill_personal_workspaces_idempotent();
-- DROP TABLE IF EXISTS public.organization_audit_logs, public.organization_budget_allocations, public.organization_wallets, public.multi_stage_approvals, public.client_review_links, public.review_comments, public.collaborative_revisions, public.project_tasks, public.team_invitations, public.organization_memberships, public.agency_clients, public.workspaces, public.organizations CASCADE;
