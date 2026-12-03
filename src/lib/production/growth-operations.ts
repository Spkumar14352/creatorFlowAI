/**
 * Phase 14 — Consent-Based Lead Store, Inactive Referral & Affiliate Stores,
 * Consent-First Email/Lifecycle Workflows, UTM Attribution, Cohort Conversion Metrics,
 * and Read-Only Growth Financial Simulator (§§16–24).
 *
 * Security & Compliance Rules:
 *  - Referral and Affiliate modules default `programActive: false` / `payoutsEnabled: false`
 *    until explicit owner commercial approval; NEVER mint live credits or payouts.
 *  - Client-side conversion callbacks can NEVER settle commissions or grant referral rewards.
 *  - Zero-denominator divisions return `null` instead of NaN or fake ratios.
 *  - Email campaigns strictly block unsubscribed/suppressed/non-consented recipients.
 */

// ---------------------------------------------------------------------------
// §16 Consent-Based Lead & Waitlist Management
// ---------------------------------------------------------------------------

export type LeadStatus =
  | "new"
  | "interested"
  | "registered"
  | "activated"
  | "converted"
  | "unsubscribed"
  | "archived";

export type MarketingLeadRecord = {
  leadId: string;
  email: string;
  name: string | null;
  preferredLanguage: "en" | "te" | "hi";
  creatorCategory: string;
  productInterest: string;
  acquisitionSource: string;
  campaignRef: string | null;
  marketingConsent: boolean;
  waitlistFeature: string | null;
  status: LeadStatus;
  createdAtIso: string;
};

export function createLeadStore() {
  const leads: MarketingLeadRecord[] = [];
  const suppressedEmails = new Set<string>();

  function captureLead(input: {
    email: string;
    name?: string | null;
    preferredLanguage?: "en" | "te" | "hi";
    creatorCategory: string;
    productInterest: string;
    acquisitionSource: string;
    campaignRef?: string | null;
    marketingConsent: boolean;
    waitlistFeature?: string | null;
  }): { ok: true; lead: MarketingLeadRecord } | { ok: false; error: string } {
    const cleanEmail = input.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (!input.marketingConsent && !input.waitlistFeature) {
      return { ok: false, error: "Explicit opt-in consent is required for marketing updates." };
    }
    const existing = leads.find((l) => l.email === cleanEmail);
    if (existing) {
      existing.productInterest = input.productInterest;
      existing.waitlistFeature = input.waitlistFeature ?? existing.waitlistFeature;
      existing.marketingConsent = input.marketingConsent;
      return { ok: true, lead: { ...existing } };
    }
    const rec: MarketingLeadRecord = {
      leadId: `lead_${(leads.length + 1).toString().padStart(4, "0")}`,
      email: cleanEmail,
      name: input.name?.trim() || null,
      preferredLanguage: input.preferredLanguage ?? "en",
      creatorCategory: input.creatorCategory,
      productInterest: input.productInterest,
      acquisitionSource: input.acquisitionSource || "organic_website",
      campaignRef: input.campaignRef?.trim() || null,
      marketingConsent: input.marketingConsent,
      waitlistFeature: input.waitlistFeature?.trim() || null,
      status: "new",
      createdAtIso: new Date().toISOString(),
    };
    leads.push(rec);
    return { ok: true, lead: { ...rec } };
  }

  function unsubscribeEmail(email: string) {
    const clean = email.trim().toLowerCase();
    suppressedEmails.add(clean);
    const found = leads.find((l) => l.email === clean);
    if (found) {
      found.status = "unsubscribed";
      found.marketingConsent = false;
    }
    return true;
  }

  function listLeadsForAdmin(actor: { isAdmin: boolean }) {
    return actor.isAdmin ? leads.map((l) => ({ ...l })) : [];
  }

  function isSuppressed(email: string) {
    return suppressedEmails.has(email.trim().toLowerCase());
  }

  return { captureLead, unsubscribeEmail, listLeadsForAdmin, isSuppressed };
}

// ---------------------------------------------------------------------------
// §17 Inactive Referral Infrastructure (Strict Anti-Fraud & Test-Only State)
// ---------------------------------------------------------------------------

export type ReferralEventRecord = {
  referralId: string;
  referralCode: string;
  referrerUserId: string;
  referredUserId: string;
  qualified: boolean;
  hypotheticalRewardCredits: number;
  actualProductionCreditsGranted: 0; // Locked at 0 while programActive === false
  rewardStatus: "test_qualified_pending_policy" | "rejected";
  createdAtIso: string;
};

export function createReferralStore(config?: {
  programActive?: boolean;
  testPolicyCreditsPerQualifiedReferral?: number;
}) {
  const programActive = config?.programActive ?? false; // Default INACTIVE (§17)
  const testReward = Math.max(0, config?.testPolicyCreditsPerQualifiedReferral ?? 25);
  const userCodes = new Map<string, string>(); // userId -> code
  const codeOwners = new Map<string, string>(); // code -> userId
  const events: ReferralEventRecord[] = [];
  const claimedReferredUsers = new Set<string>();

  function getOrCreateCode(userId: string): { code: string; programActive: boolean } {
    const existing = userCodes.get(userId);
    if (existing) return { code: existing, programActive };
    const cleanSlug = userId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "USR";
    const code = `CF-${cleanSlug}-${(userCodes.size + 1).toString().padStart(3, "0")}`;
    userCodes.set(userId, code);
    codeOwners.set(code, userId);
    return { code, programActive };
  }

  function recordReferralQualification(input: {
    referralCode: string;
    referredUserId: string;
    serverVerifiedQualification: boolean;
  }): { ok: true; event: ReferralEventRecord } | { ok: false; error: string } {
    if (!input.serverVerifiedQualification) {
      return { ok: false, error: "Client-side qualification cannot grant referral rewards; trusted server verification required." };
    }
    const referrerUserId = codeOwners.get(input.referralCode);
    if (!referrerUserId) return { ok: false, error: "Invalid referral code." };
    if (referrerUserId === input.referredUserId) {
      return { ok: false, error: "Self-referrals are blocked." };
    }
    if (claimedReferredUsers.has(input.referredUserId)) {
      return { ok: false, error: "Duplicate referral reward blocked: user already attributed." };
    }
    claimedReferredUsers.add(input.referredUserId);
    const ev: ReferralEventRecord = {
      referralId: `ref_${(events.length + 1).toString().padStart(4, "0")}`,
      referralCode: input.referralCode,
      referrerUserId,
      referredUserId: input.referredUserId,
      qualified: true,
      hypotheticalRewardCredits: testReward,
      actualProductionCreditsGranted: 0,
      rewardStatus: "test_qualified_pending_policy",
      createdAtIso: new Date().toISOString(),
    };
    events.push(ev);
    return { ok: true, event: { ...ev } };
  }

  return {
    isProgramActive: () => programActive,
    getOrCreateCode,
    recordReferralQualification,
    listEvents: () => events.map((e) => ({ ...e })),
  };
}

// ---------------------------------------------------------------------------
// §18 Inactive Affiliate Program (Server-Verified Commission & Refund Reversal)
// ---------------------------------------------------------------------------

export type AffiliateCategory =
  | "tech_youtuber"
  | "ai_reviewer"
  | "telugu_creator"
  | "hindi_creator"
  | "educational_channel"
  | "digital_marketer"
  | "creator_community";

export type AffiliateProfile = {
  affiliateId: string;
  userId: string;
  displayName: string;
  category: AffiliateCategory;
  trackingCode: string;
  disclosureAccepted: boolean;
  status: "pending_review" | "approved" | "suspended";
  createdAtIso: string;
};

export type AffiliateConversionRecord = {
  conversionId: string;
  affiliateId: string;
  paymentOrderId: string;
  netEligibleCents: number;
  commissionRatePct: number;
  commissionCents: number;
  status: "pending_payout_disabled" | "reversed_refund" | "reversed_chargeback";
};

export function createAffiliateStore() {
  const payoutsEnabled = false as const; // Strictly disabled in Phase 14 (§18 / §35)
  const affiliates: AffiliateProfile[] = [];
  const conversions: AffiliateConversionRecord[] = [];
  const processedOrderIds = new Set<string>();

  function applyAffiliate(input: {
    userId: string;
    displayName: string;
    category: AffiliateCategory;
    disclosureAccepted: boolean;
  }): { ok: true; affiliate: AffiliateProfile } | { ok: false; error: string } {
    if (!input.disclosureAccepted) {
      return { ok: false, error: "Affiliate advertising disclosure acceptance is mandatory." };
    }
    const profile: AffiliateProfile = {
      affiliateId: `aff_${(affiliates.length + 1).toString().padStart(4, "0")}`,
      userId: input.userId,
      displayName: input.displayName.trim(),
      category: input.category,
      trackingCode: `PARTNER${(affiliates.length + 1).toString().padStart(3, "0")}`,
      disclosureAccepted: true,
      status: "pending_review",
      createdAtIso: new Date().toISOString(),
    };
    affiliates.push(profile);
    return { ok: true, affiliate: { ...profile } };
  }

  function approveAffiliate(actor: { isAdmin: boolean }, affiliateId: string) {
    if (!actor.isAdmin) return { ok: false as const, error: "Forbidden." };
    const found = affiliates.find((a) => a.affiliateId === affiliateId);
    if (!found) return { ok: false as const, error: "Affiliate not found." };
    found.status = "approved";
    return { ok: true as const, affiliate: { ...found } };
  }

  function recordVerifiedConversion(input: {
    affiliateId: string;
    paymentOrderId: string;
    grossPaidCents: number;
    taxCents: number;
    testPolicyCommissionPct: number;
    serverPaymentVerified: boolean;
  }): { ok: true; conversion: AffiliateConversionRecord } | { ok: false; error: string } {
    if (!input.serverPaymentVerified) {
      return { ok: false, error: "Only trusted server payment webhook events may attribute affiliate commissions." };
    }
    const aff = affiliates.find((a) => a.affiliateId === input.affiliateId && a.status === "approved");
    if (!aff) return { ok: false, error: "Affiliate not approved." };
    if (processedOrderIds.has(input.paymentOrderId)) {
      return { ok: false, error: "Duplicate commission prevented for order ID." };
    }
    processedOrderIds.add(input.paymentOrderId);
    const netEligibleCents = Math.max(0, Math.round(input.grossPaidCents - input.taxCents));
    const commissionCents = Math.round((netEligibleCents * input.testPolicyCommissionPct) / 100);
    const conv: AffiliateConversionRecord = {
      conversionId: `conv_${(conversions.length + 1).toString().padStart(4, "0")}`,
      affiliateId: aff.affiliateId,
      paymentOrderId: input.paymentOrderId,
      netEligibleCents,
      commissionRatePct: input.testPolicyCommissionPct,
      commissionCents,
      status: "pending_payout_disabled",
    };
    conversions.push(conv);
    return { ok: true, conversion: { ...conv } };
  }

  function reverseConversionOnRefund(paymentOrderId: string, reason: "refund" | "chargeback") {
    const conv = conversions.find((c) => c.paymentOrderId === paymentOrderId);
    if (!conv) return { ok: false as const, error: "Conversion not found." };
    conv.commissionCents = 0;
    conv.status = reason === "refund" ? "reversed_refund" : "reversed_chargeback";
    return { ok: true as const, conversion: { ...conv } };
  }

  return {
    isPayoutsEnabled: () => payoutsEnabled,
    applyAffiliate,
    approveAffiliate,
    recordVerifiedConversion,
    reverseConversionOnRefund,
    listConversions: () => conversions.map((c) => ({ ...c })),
  };
}

// ---------------------------------------------------------------------------
// §19–§20 Consent-Based Email & Lifecycle Simulation Engine (Mock-Only Safe)
// ---------------------------------------------------------------------------

export function createEmailConsentDispatcher() {
  const sentKeys = new Set<string>();
  const mockDeliveryLog: Array<{ email: string; campaignId: string; kind: "transactional" | "marketing"; status: "mock_sent" | "blocked_suppressed" | "blocked_no_consent" | "blocked_duplicate" }> = [];

  function simulateSend(input: {
    recipientEmail: string;
    campaignId: string;
    kind: "transactional" | "marketing";
    hasMarketingConsent: boolean;
    isUnsubscribedOrSuppressed: boolean;
  }) {
    const cleanEmail = input.recipientEmail.trim().toLowerCase();
    const dedupeKey = `${cleanEmail}::${input.campaignId}`;

    if (sentKeys.has(dedupeKey)) {
      mockDeliveryLog.push({ email: cleanEmail, campaignId: input.campaignId, kind: input.kind, status: "blocked_duplicate" });
      return { delivered: false, reason: "blocked_duplicate" as const };
    }
    if (input.kind === "marketing") {
      if (input.isUnsubscribedOrSuppressed) {
        mockDeliveryLog.push({ email: cleanEmail, campaignId: input.campaignId, kind: input.kind, status: "blocked_suppressed" });
        return { delivered: false, reason: "blocked_suppressed" as const };
      }
      if (!input.hasMarketingConsent) {
        mockDeliveryLog.push({ email: cleanEmail, campaignId: input.campaignId, kind: input.kind, status: "blocked_no_consent" });
        return { delivered: false, reason: "blocked_no_consent" as const };
      }
    }
    sentKeys.add(dedupeKey);
    mockDeliveryLog.push({ email: cleanEmail, campaignId: input.campaignId, kind: input.kind, status: "mock_sent" });
    return { delivered: true, mode: "local_mock_preview" as const };
  }

  return { simulateSend, getMockLog: () => [...mockDeliveryLog] };
}

// ---------------------------------------------------------------------------
// §22–§23 Privacy-Conscious UTM Attribution & Zero-Denominator-Safe Growth Math
// ---------------------------------------------------------------------------

export type UtmAttributionPayload = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string | null;
  utm_term: string | null;
  referralCode: string | null;
  affiliateCode: string | null;
};

export function parseSafeAttributionParams(searchParams: Record<string, string | undefined>): UtmAttributionPayload {
  return {
    utm_source: searchParams.utm_source?.trim() || "unattributed",
    utm_medium: searchParams.utm_medium?.trim() || "unattributed",
    utm_campaign: searchParams.utm_campaign?.trim() || "unattributed",
    utm_content: searchParams.utm_content?.trim() || null,
    utm_term: searchParams.utm_term?.trim() || null,
    referralCode: searchParams.ref?.trim() || null,
    affiliateCode: searchParams.aff?.trim() || null,
  };
}

export function computeGrowthCohortMetrics(input: {
  isSyntheticTest: boolean;
  eligibleVisitors: number;
  registrations: number;
  activatedUsers: number;
  payingCustomers: number;
  openingCustomers: number;
  churnedCustomers: number;
  acquisitionExpenditureUsd: number;
  attributableRevenueUsd: number;
}) {
  const pct = (num: number, den: number) =>
    den <= 0 ? null : Number(((num / den) * 100).toFixed(2));
  const ratio = (num: number, den: number) =>
    den <= 0 ? null : Number((num / den).toFixed(2));

  return {
    dataLabel: input.isSyntheticTest ? ("synthetic_test" as const) : ("recorded_actual" as const),
    websiteToRegistrationPct: pct(input.registrations, input.eligibleVisitors),
    activationRatePct: pct(input.activatedUsers, input.registrations),
    paidConversionPct: pct(input.payingCustomers, input.registrations),
    churnRatePct: pct(input.churnedCustomers, input.openingCustomers),
    customerAcquisitionCostUsd: ratio(input.acquisitionExpenditureUsd, input.payingCustomers),
    marketingReturnMultiple: ratio(input.attributableRevenueUsd, input.acquisitionExpenditureUsd),
  };
}

// ---------------------------------------------------------------------------
// §24 Read-Only Marketing Financial Simulator (Never Touches Live Plans)
// ---------------------------------------------------------------------------

export type GrowthSimulationInput = {
  monthlyVisitors: number;
  registrationConversionPct: number;
  activationPct: number;
  paidConversionPct: number;
  avgSubscriptionUsd: number;
  avgDirectServiceCostUsd: number;
  marketingBudgetUsd: number;
  affiliateCommissionPct: number;
  referralRewardExpenseUsd: number;
  monthlyChurnPct: number;
};

export function simulateGrowthEconomics(input: GrowthSimulationInput) {
  const newRegisteredUsers = Math.floor(input.monthlyVisitors * (input.registrationConversionPct / 100));
  const activatedUsers = Math.floor(newRegisteredUsers * (input.activationPct / 100));
  const newPayingCustomers = Math.floor(newRegisteredUsers * (input.paidConversionPct / 100));
  const mrrAddedUsd = Number((newPayingCustomers * input.avgSubscriptionUsd).toFixed(2));
  const affiliateCostUsd = Number((mrrAddedUsd * (input.affiliateCommissionPct / 100)).toFixed(2));
  const directServiceCostUsd = Number((newPayingCustomers * input.avgDirectServiceCostUsd).toFixed(2));
  const totalAcquisitionSpendUsd = Number(
    (input.marketingBudgetUsd + affiliateCostUsd + input.referralRewardExpenseUsd).toFixed(2),
  );
  const estimatedNetContributionUsd = Number(
    (mrrAddedUsd - directServiceCostUsd - totalAcquisitionSpendUsd).toFixed(2),
  );
  const simulatedCacUsd =
    newPayingCustomers > 0 ? Number((totalAcquisitionSpendUsd / newPayingCustomers).toFixed(2)) : null;

  return {
    hypothetical: true as const,
    mutatesLivePricing: false as const,
    authorizesAdSpend: false as const,
    newRegisteredUsers,
    activatedUsers,
    newPayingCustomers,
    mrrAddedUsd,
    directServiceCostUsd,
    totalAcquisitionSpendUsd,
    estimatedNetContributionUsd,
    simulatedCacUsd,
    estimatedLtvUsd:
      input.monthlyChurnPct > 0
        ? Number(((input.avgSubscriptionUsd - input.avgDirectServiceCostUsd) / (input.monthlyChurnPct / 100)).toFixed(2))
        : null,
  };
}
