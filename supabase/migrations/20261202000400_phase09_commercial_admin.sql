-- ============================================================================
-- Phase 09 Additive Migration: Commercial Pricing Proposals, Usage Metering,
-- Spending Limits & Append-Only Admin Audit Logs (DRAFT ONLY — never run on prod)
--
-- Reuses existing tables:
--   `pricing_plans`, `subscriptions`, `payments`, `credit_ledger`, `credit_packs`,
--   `razorpay_webhook_events`, `usage_history`, `user_roles`, `offers`,
--   `offer_redemptions`, `app_settings`.
-- ============================================================================

-- 1. Draft Pricing Change Proposals (never alters live pricing without owner approval)
CREATE TABLE IF NOT EXISTS public.pricing_plan_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proposer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_plan_code TEXT NOT NULL,
  proposed_monthly_usd NUMERIC(10, 2),
  proposed_yearly_usd NUMERIC(10, 2),
  proposed_included_credits INTEGER,
  rationale TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_owner_approval' CHECK (status IN ('pending_owner_approval', 'approved', 'rejected')),
  approved_by_owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Provider & Workspace Spending Guardrails
CREATE TABLE IF NOT EXISTS public.provider_spending_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_kind TEXT NOT NULL CHECK (scope_kind IN ('global_provider', 'plan_tier', 'workspace', 'user')),
  scope_key TEXT NOT NULL,
  max_cost_per_generation_micro_usd BIGINT NOT NULL DEFAULT 500000, -- $0.50 default cap
  max_daily_micro_usd BIGINT NOT NULL DEFAULT 25000000,          -- $25.00 daily ceiling
  max_monthly_micro_usd BIGINT NOT NULL DEFAULT 250000000,       -- $250.00 monthly ceiling
  circuit_breaker_open BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (scope_kind, scope_key)
);

-- 3. Integer-Safe Multi-Currency Usage Metering Records
CREATE TABLE IF NOT EXISTS public.usage_metering_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  job_id UUID REFERENCES public.generation_jobs(id) ON DELETE SET NULL,
  engine_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  quantity BIGINT NOT NULL DEFAULT 1,
  billing_unit TEXT NOT NULL,
  estimated_micro_usd BIGINT,
  confirmed_micro_usd BIGINT,
  fx_usd_to_inr NUMERIC(10, 4),
  fx_source TEXT,
  customer_credits_charged INTEGER NOT NULL DEFAULT 0,
  pricing_version TEXT NOT NULL,
  reconciliation_status TEXT NOT NULL DEFAULT 'estimated' CHECK (reconciliation_status IN ('estimated', 'confirmed', 'unreconciled', 'unavailable')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usage_metering_user_time
  ON public.usage_metering_records (user_id, created_at DESC);

-- 4. Append-Only Admin Security & Financial Audit Logs
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  previous_value JSONB,
  new_value JSONB,
  correlation_id TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('allowed', 'denied', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent UPDATE / DELETE on audit logs (append-only integrity)
CREATE OR REPLACE FUNCTION public.prevent_audit_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'admin_audit_logs is append-only; updates and deletes are prohibited.';
END;
$$;

DROP TRIGGER IF EXISTS trg_admin_audit_immutable ON public.admin_audit_logs;
CREATE TRIGGER trg_admin_audit_immutable
  BEFORE UPDATE OR DELETE ON public.admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_mutation();

-- Enable RLS
ALTER TABLE public.pricing_plan_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_spending_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_metering_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS owner_read_usage ON public.usage_metering_records;
CREATE POLICY owner_read_usage ON public.usage_metering_records
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS admin_only_proposals ON public.pricing_plan_proposals;
CREATE POLICY admin_only_proposals ON public.pricing_plan_proposals
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS admin_only_limits ON public.provider_spending_limits;
CREATE POLICY admin_only_limits ON public.provider_spending_limits
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS admin_audit_insert_select ON public.admin_audit_logs;
CREATE POLICY admin_audit_insert_select ON public.admin_audit_logs
  FOR SELECT USING (public.is_admin(auth.uid()));
CREATE POLICY admin_audit_insert_only ON public.admin_audit_logs
  FOR INSERT WITH CHECK (public.is_admin(auth.uid()) AND actor_user_id = auth.uid());
