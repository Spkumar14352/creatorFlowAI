-- ============================================================================
-- Phase 14 Additive Migration: Growth, Organic Marketing, Blog, Consent Leads,
-- Inactive Referrals & Affiliates, Attribution & Marketing Approvals
-- (DRAFT ONLY — never run on production DB without explicit owner approval)
-- ============================================================================

-- 1. Marketing Campaigns (zero auto ad spend)
CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  objective TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  target_audience TEXT NOT NULL,
  target_language TEXT NOT NULL CHECK (target_language IN ('en', 'te', 'hi')),
  channel TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  planned_budget_usd NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (planned_budget_usd >= 0),
  approved_budget_usd NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (approved_budget_usd >= 0),
  actual_spend_usd NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (actual_spend_usd >= 0),
  landing_page TEXT NOT NULL,
  utm_campaign TEXT NOT NULL,
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  content_approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (content_approval_status IN ('pending', 'approved', 'invalidated')),
  budget_approved_by_owner BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'scheduled', 'active', 'paused', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Blog & Resource Articles (Public read ONLY when approved & published)
CREATE TABLE IF NOT EXISTS public.marketing_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  body_markdown TEXT NOT NULL,
  author TEXT NOT NULL,
  category TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en', 'te', 'hi')),
  seo_title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  content_version_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'review', 'approved', 'published', 'unpublished', 'archived')),
  approved_by_admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Consent-Based Leads & Email Suppression
CREATE TABLE IF NOT EXISTS public.marketing_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'te', 'hi')),
  creator_category TEXT NOT NULL DEFAULT 'creator',
  product_interest TEXT NOT NULL,
  acquisition_source TEXT NOT NULL DEFAULT 'organic_website',
  campaign_ref TEXT,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  waitlist_feature TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'interested', 'registered', 'activated', 'converted', 'unsubscribed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.email_suppressions (
  email TEXT PRIMARY KEY,
  reason TEXT NOT NULL,
  suppressed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Inactive Referral Infrastructure (program disabled until policy approval)
CREATE TABLE IF NOT EXISTS public.referral_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  program_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.referral_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_code TEXT NOT NULL REFERENCES public.referral_codes(code) ON DELETE RESTRICT,
  referrer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  CHECK (referrer_user_id <> referred_user_id),
  qualified BOOLEAN NOT NULL DEFAULT FALSE,
  reward_status TEXT NOT NULL DEFAULT 'inactive_pending_policy',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Inactive Affiliate Infrastructure
CREATE TABLE IF NOT EXISTS public.affiliate_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  tracking_code TEXT NOT NULL UNIQUE,
  disclosure_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'approved', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.affiliate_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliate_profiles(id) ON DELETE RESTRICT,
  payment_order_id TEXT NOT NULL UNIQUE,
  net_eligible_cents BIGINT NOT NULL DEFAULT 0,
  commission_rate_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  commission_cents BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending_payout_disabled' CHECK (status IN ('pending_payout_disabled', 'reversed_refund', 'reversed_chargeback')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Privacy-Conscious Attribution & Opt-In Testimonials
CREATE TABLE IF NOT EXISTS public.attribution_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  utm_source TEXT NOT NULL DEFAULT 'unattributed',
  utm_medium TEXT NOT NULL DEFAULT 'unattributed',
  utm_campaign TEXT NOT NULL DEFAULT 'unattributed',
  referral_code TEXT,
  affiliate_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_display TEXT NOT NULL,
  role_label TEXT NOT NULL,
  quote TEXT NOT NULL,
  permission_granted BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by_admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  withdrawn_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS across all Phase 14 tables
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_suppressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_conversions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attribution_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_testimonials ENABLE ROW LEVEL SECURITY;

-- Admin-only access on internal growth tables
CREATE POLICY "Admins manage marketing_campaigns" ON public.marketing_campaigns
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins manage marketing_leads" ON public.marketing_leads
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins manage email_suppressions" ON public.email_suppressions
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins manage affiliate_conversions" ON public.affiliate_conversions
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- Public read strictly for approved & published blog articles / opt-in testimonials
CREATE POLICY "Public reads published articles" ON public.marketing_articles
  FOR SELECT TO anon, authenticated USING (status = 'published' AND approved_by_admin_id IS NOT NULL);
CREATE POLICY "Admins manage marketing_articles" ON public.marketing_articles
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Public reads approved testimonials" ON public.customer_testimonials
  FOR SELECT TO anon, authenticated USING (permission_granted = TRUE AND approved_by_admin_id IS NOT NULL AND withdrawn_at IS NULL);
CREATE POLICY "Admins manage customer_testimonials" ON public.customer_testimonials
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

-- Owner-scoped read-only for referrals & affiliate profiles (financial rewards/conversions written strictly by server service role)
CREATE POLICY "Users read own referral_codes" ON public.referral_codes
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users read own referral_events" ON public.referral_events
  FOR SELECT USING (auth.uid() = referrer_user_id);
CREATE POLICY "Users read own affiliate_profile" ON public.affiliate_profiles
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins manage affiliate_profiles" ON public.affiliate_profiles
  FOR ALL USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
