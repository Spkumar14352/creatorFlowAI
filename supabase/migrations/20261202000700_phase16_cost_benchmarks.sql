-- ============================================================================
-- Phase 16 Additive Migration: AI Model Pricing Versions, Benchmark Runs,
-- Provider Reliability State & Scoped Asset Reuse Registry
-- (DRAFT ONLY — never run on production DB without explicit owner approval)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_model_pricing_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  model_version TEXT NOT NULL,
  billing_unit TEXT NOT NULL,
  provider_price_micro_usd BIGINT,
  min_billed_floor_units NUMERIC(10, 4),
  original_currency TEXT NOT NULL DEFAULT 'USD',
  lifecycle_status TEXT NOT NULL DEFAULT 'Awaiting benchmark',
  effective_date DATE NOT NULL,
  verified_date DATE NOT NULL DEFAULT CURRENT_DATE,
  source_reference TEXT NOT NULL,
  UNIQUE (model_id, effective_date, model_version)
);

CREATE TABLE IF NOT EXISTS public.ai_model_benchmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  model_id TEXT NOT NULL,
  model_version TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  test_case_name TEXT NOT NULL,
  processing_ms INTEGER NOT NULL DEFAULT 0,
  technical_validation_passed BOOLEAN NOT NULL DEFAULT FALSE,
  human_quality_rating INTEGER CHECK (human_quality_rating BETWEEN 1 AND 5),
  weighted_category_score NUMERIC(6, 2),
  estimated_micro_usd BIGINT NOT NULL DEFAULT 0,
  confirmed_micro_usd BIGINT,
  is_simulated_or_mock BOOLEAN NOT NULL DEFAULT TRUE,
  benchmarked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.provider_reliability_state (
  provider TEXT PRIMARY KEY,
  success_count BIGINT NOT NULL DEFAULT 0,
  failure_count BIGINT NOT NULL DEFAULT 0,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  uncertain_billing_holds BIGINT NOT NULL DEFAULT 0,
  failed_expense_micro_usd BIGINT NOT NULL DEFAULT 0,
  circuit_open BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.scoped_asset_reuse_cache (
  cache_key TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  model_id TEXT NOT NULL,
  model_version TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  asset_ref TEXT NOT NULL,
  avoided_micro_usd BIGINT NOT NULL DEFAULT 0,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_model_pricing_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_model_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_reliability_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scoped_asset_reuse_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage ai_model_pricing_versions" ON public.ai_model_pricing_versions
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins manage ai_model_benchmarks" ON public.ai_model_benchmarks
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins manage provider_reliability_state" ON public.provider_reliability_state
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Owner reads/writes own scoped_asset_reuse_cache" ON public.scoped_asset_reuse_cache
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
