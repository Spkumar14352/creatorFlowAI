import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import {
  CREATORFLOW_BRAND_POSITIONING,
  INTERNAL_MARKETING_BRAND_KIT,
  MARKETING_WORKFLOW_TEMPLATES,
  SEO_USE_CASE_TEMPLATES,
  THIRTY_DAY_ORGANIC_CALENDAR,
  createBlogRepository,
  createMarketingCampaignStore,
  createTestimonialStore,
} from "../../src/lib/production/growth-strategy.ts";
import {
  computeGrowthCohortMetrics,
  createAffiliateStore,
  createEmailConsentDispatcher,
  createLeadStore,
  createReferralStore,
  parseSafeAttributionParams,
  simulateGrowthEconomics,
} from "../../src/lib/production/growth-operations.ts";
import {
  addClip,
  createTimelineComposition,
  toFlowRenderSpec,
} from "../../src/lib/production/flow-editor.ts";
import { buildSyntheticWavBytes } from "../../src/lib/production/flow-audio-client.ts";
import {
  rasterizeGraphicsSlideWithFfmpeg,
  renderFlowEditorComposition,
} from "../../src/lib/production/flow-render.server.ts";
import { createApprovalCenter } from "../../src/lib/production/human-approvals.ts";

const ROOT = resolve(process.cwd());
const ARTIFACTS_DIR = resolve(ROOT, ".local-artifacts/phase14");

test("Scenario A (§32): Internal Marketing Project -> EN/TE/HI Prep -> Real Local Promo MP4 & Thumbnail + Human Approval (INR 0)", async () => {
  mkdirSync(ARTIFACTS_DIR, { recursive: true });

  // Verify brand isolation & workflow template guardrails
  assert.equal(INTERNAL_MARKETING_BRAND_KIT.neverAccessesCustomerWorkspaces, true);
  assert.equal(MARKETING_WORKFLOW_TEMPLATES.length, 10);
  assert.equal(
    MARKETING_WORKFLOW_TEMPLATES.every((t) => !t.autoPaidGeneration && !t.autoExternalPublish),
    true,
  );

  // 1. Render Promotional Slide & Thumbnail via FFmpeg (INR 0 deterministic graphics)
  const sceneSlidePath = resolve(ARTIFACTS_DIR, "promo-scene-01.png");
  const promoThumbPath = resolve(ARTIFACTS_DIR, "creatorflow-promo-thumbnail.png");

  const sceneImg = await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#120D24",
    titleText: "CreatorFlowAI by ProdXStore",
    subtitleText: "From Idea to Ready-to-Publish Content (EN / TE / HI)",
    badgeText: "PRODUCT DEMO",
    language: "en",
    outputPath: sceneSlidePath,
  });
  assert.equal(sceneImg.byteSize > 1000, true);

  const thumbImg = await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#18102D",
    titleText: "One Visual Master",
    subtitleText: "3 Languages Without Re-Rendering",
    badgeText: "TELUGU + HINDI + EN",
    language: "en",
    outputPath: promoThumbPath,
  });
  assert.equal(thumbImg.byteSize > 1000, true);

  // 2. Deterministic PCM WAV audio stem (INR 0)
  const audioPath = resolve(ARTIFACTS_DIR, "promo-audio-stem.wav");
  const wav = buildSyntheticWavBytes({ frequenciesHz: [440, 554], durationSec: 2.2 });
  writeFileSync(audioPath, wav);

  // 3. FlowEditor Composition -> FFmpeg MP4 Export + FFprobe Verification
  let comp = createTimelineComposition({
    id: "mkt_promo_cmp_01",
    projectId: "mkt_internal_proj_01",
    title: "CreatorFlowAI Promo Test Video",
    aspectRatio: "16:9",
    resolution: "720p",
    fps: 24,
    language: "en",
  });
  const vidTrack = comp.tracks.find((t) => t.kind === "video")!;
  const voTrack = comp.tracks.find((t) => t.kind === "voiceover")!;
  comp = addClip(comp, {
    id: "promo_v1",
    trackId: vidTrack.id,
    kind: "video",
    label: "Promo Card 1",
    sourceKind: "image",
    sourcePath: sceneSlidePath,
    startMs: 0,
    durationMs: 2200,
  });
  comp = addClip(comp, {
    id: "promo_vo1",
    trackId: voTrack.id,
    kind: "voiceover",
    label: "Promo Audio",
    sourceKind: "audio",
    sourcePath: audioPath,
    startMs: 0,
    durationMs: 2200,
  });

  const renderSpec = toFlowRenderSpec(comp);
  const mp4OutPath = resolve(ARTIFACTS_DIR, "creatorflow-promo-test.mp4");
  const rendered = await renderFlowEditorComposition({
    spec: renderSpec,
    outputPath: mp4OutPath,
  });

  assert.equal(rendered.probe.byteSize > 5000, true);
  assert.equal(rendered.probe.durationSec >= 1.5, true);
  assert.equal(Boolean(rendered.probe.videoCodec), true);

  // 4. Submit for mandatory Human Approval before any distribution
  const approvals = createApprovalCenter();
  const pendingApproval = approvals.submitForApproval({
    userId: "admin_mkt_01",
    projectId: "mkt_internal_proj_01",
    targetType: "publish_package",
    targetLabel: "CreatorFlowAI Launch Promo Video + Captions",
    payloadForHash: JSON.stringify({
      videoPath: rendered.outputPath,
      byteSize: rendered.probe.byteSize,
      thumbPath: thumbImg.outputPath,
      captions: {
        en: "Transform ideas into structured timelines cleanly.",
        te: "ఒకే విజువల్ మాస్టర్‌తో తెలుగు కంటెంట్ నిర్మించండి.",
        hi: "एक विज़ुअल मास्टर से हिंदी वीडियो तैयार करें।",
      },
    }),
    versionNumber: 1,
  });
  assert.equal(pendingApproval.status, "pending");
});

test("Scenario B & Campaigns (§32): Organic SEO Blog Draft, Edit Hash Invalidation, Admin Publish & Non-Auth Reject", () => {
  const blog = createBlogRepository();
  const campaigns = createMarketingCampaignStore();

  // Admin campaign creation & budget guard (rejects pre-authorized spend on draft create)
  const badBudget = campaigns.createCampaign(
    { userId: "admin_1", isAdmin: true },
    {
      name: "Bad Pre-Spend",
      objective: "product_awareness",
      description: "Test",
      targetAudience: "YouTubers",
      targetLanguage: "en",
      channel: "YouTube",
      startDate: "2026-12-05",
      endDate: "2027-01-05",
      plannedBudgetUsd: 100,
      approvedBudgetUsd: 50,
      landingPage: "/use-cases",
      utmCampaign: "test_budget",
    },
  );
  assert.equal(badBudget.ok, false);

  const cmpRes = campaigns.createCampaign(
    { userId: "admin_1", isAdmin: true },
    {
      name: "30-Day Organic Launch",
      objective: "product_education",
      description: "Zero ad spend educational walkthroughs",
      targetAudience: "Telugu & English Creators",
      targetLanguage: "te",
      channel: "YouTube + Blog",
      startDate: "2026-12-05",
      endDate: "2027-01-04",
      plannedBudgetUsd: 0,
      approvedBudgetUsd: 0,
      landingPage: "/use-cases",
      utmCampaign: "organic_30day",
    },
  );
  assert.equal(cmpRes.ok, true);
  if (cmpRes.ok) {
    assert.equal(campaigns.transitionStatus({ isAdmin: true }, cmpRes.campaign.campaignId, "active").ok, false);
    assert.equal(campaigns.approveCampaignContent({ isAdmin: true }, cmpRes.campaign.campaignId).ok, true);
    assert.equal(campaigns.transitionStatus({ isAdmin: true }, cmpRes.campaign.campaignId, "active").ok, true);
  }

  // Non-admin rejected cleanly
  assert.equal(campaigns.listCampaigns({ isAdmin: false }).length, 0);

  // Blog draft -> publish -> edit hash invalidates prior approval
  const draft = blog.createDraft(
    { isAdmin: true },
    {
      slug: "phase14-ai-video-editing-guide",
      title: "Original AI Video Editing Tutorial",
      summary: "Human-edited guide for split, trim & subtitles.",
      bodyParagraphs: ["Verify your cuts cleanly before export."],
      author: "ProdXStore Team",
      category: "tutorial",
      tags: ["FlowEditor", "Tutorial"],
      language: "en",
      seoTitle: "Original AI Video Editing Tutorial — CreatorFlowAI",
      metaDescription: "Practical timeline tutorial.",
      citations: ["FlowEditor Docs"],
    },
  );
  assert.equal(draft.ok, true);
  if (!draft.ok) return;

  assert.equal(blog.approveAndPublish({ userId: "u1", isAdmin: false }, draft.article.articleId, true).ok, false);
  const pub = blog.approveAndPublish({ userId: "admin_1", isAdmin: true }, draft.article.articleId, true);
  assert.equal(pub.ok, true);
  const initialHash = pub.ok ? pub.article.contentVersionHash : "";

  const edited = blog.updateDraft({ isAdmin: true }, draft.article.articleId, {
    title: "Updated AI Video Editing Tutorial v2",
  });
  assert.equal(edited.ok, true);
  if (edited.ok) {
    assert.notEqual(edited.article.contentVersionHash, initialHash);
    assert.equal(edited.article.approvedByAdminId, null);
    assert.equal(edited.article.status, "review");
  }
});

test("Scenario C & D (§32): Inactive Referral Anti-Fraud & Affiliate Refund Commission Reversal", () => {
  const referrals = createReferralStore({ programActive: false, testPolicyCreditsPerQualifiedReferral: 25 });
  assert.equal(referrals.isProgramActive(), false);
  const { code } = referrals.getOrCreateCode("creator_alpha");

  // Block client-side spoof, self-referral, and duplicates
  assert.equal(
    referrals.recordReferralQualification({ referralCode: code, referredUserId: "creator_beta", serverVerifiedQualification: false }).ok,
    false,
  );
  assert.equal(
    referrals.recordReferralQualification({ referralCode: code, referredUserId: "creator_alpha", serverVerifiedQualification: true }).ok,
    false,
  );
  const firstQual = referrals.recordReferralQualification({
    referralCode: code,
    referredUserId: "creator_beta",
    serverVerifiedQualification: true,
  });
  assert.equal(firstQual.ok, true);
  if (firstQual.ok) {
    assert.equal(firstQual.event.actualProductionCreditsGranted, 0);
    assert.equal(firstQual.event.hypotheticalRewardCredits, 25);
  }
  assert.equal(
    referrals.recordReferralQualification({ referralCode: code, referredUserId: "creator_beta", serverVerifiedQualification: true }).ok,
    false,
  );

  // Affiliate flow
  const affiliates = createAffiliateStore();
  assert.equal(affiliates.isPayoutsEnabled(), false);
  assert.equal(
    affiliates.applyAffiliate({ userId: "p1", displayName: "TeluguTech", category: "telugu_creator", disclosureAccepted: false }).ok,
    false,
  );
  const applied = affiliates.applyAffiliate({
    userId: "p1",
    displayName: "TeluguTech",
    category: "telugu_creator",
    disclosureAccepted: true,
  });
  assert.equal(applied.ok, true);
  if (!applied.ok) return;

  assert.equal(affiliates.approveAffiliate({ isAdmin: true }, applied.affiliate.affiliateId).ok, true);
  const conv = affiliates.recordVerifiedConversion({
    affiliateId: applied.affiliate.affiliateId,
    paymentOrderId: "order_rzp_001",
    grossPaidCents: 1900,
    taxCents: 300,
    testPolicyCommissionPct: 20,
    serverPaymentVerified: true,
  });
  assert.equal(conv.ok, true);
  if (conv.ok) assert.equal(conv.conversion.commissionCents, 320); // 20% of 1600 net

  // Refund reverses commission cleanly to 0
  const reversed = affiliates.reverseConversionOnRefund("order_rzp_001", "refund");
  assert.equal(reversed.ok, true);
  if (reversed.ok) {
    assert.equal(reversed.conversion.commissionCents, 0);
    assert.equal(reversed.conversion.status, "reversed_refund");
  }
});

test("Scenario E, F, G & §33: Consent Email, Attribution/Cohort Math, Growth Simulator & 30-Day Plan", () => {
  // Scenario E — Leads & Email Consent
  const leads = createLeadStore();
  const dispatcher = createEmailConsentDispatcher();
  assert.equal(
    leads.captureLead({
      email: "noconsent@example.com",
      creatorCategory: "youtuber",
      productInterest: "tutorials",
      acquisitionSource: "blog",
      marketingConsent: false,
    }).ok,
    false,
  );
  const captured = leads.captureLead({
    email: "optin@example.com",
    creatorCategory: "telugu_creator",
    productInterest: "tutorials",
    acquisitionSource: "blog",
    marketingConsent: true,
  });
  assert.equal(captured.ok, true);

  assert.equal(
    dispatcher.simulateSend({
      recipientEmail: "optin@example.com",
      campaignId: "cmp_edu_1",
      kind: "marketing",
      hasMarketingConsent: true,
      isUnsubscribedOrSuppressed: false,
    }).delivered,
    true,
  );
  // Duplicate campaign blocked
  assert.equal(
    dispatcher.simulateSend({
      recipientEmail: "optin@example.com",
      campaignId: "cmp_edu_1",
      kind: "marketing",
      hasMarketingConsent: true,
      isUnsubscribedOrSuppressed: false,
    }).delivered,
    false,
  );
  // Unsubscribe suppresses future marketing campaigns
  leads.unsubscribeEmail("optin@example.com");
  assert.equal(leads.isSuppressed("optin@example.com"), true);
  assert.equal(
    dispatcher.simulateSend({
      recipientEmail: "optin@example.com",
      campaignId: "cmp_edu_2",
      kind: "marketing",
      hasMarketingConsent: true,
      isUnsubscribedOrSuppressed: true,
    }).delivered,
    false,
  );

  // Scenario F — Attribution & Zero-Denominator Guard
  const emptyAttr = parseSafeAttributionParams({});
  assert.equal(emptyAttr.utm_source, "unattributed");
  const cohort = computeGrowthCohortMetrics({
    isSyntheticTest: true,
    eligibleVisitors: 0,
    registrations: 40,
    activatedUsers: 18,
    payingCustomers: 0,
    openingCustomers: 10,
    churnedCustomers: 1,
    acquisitionExpenditureUsd: 0,
    attributableRevenueUsd: 0,
  });
  assert.equal(cohort.websiteToRegistrationPct, null);
  assert.equal(cohort.customerAcquisitionCostUsd, null);
  assert.equal(cohort.activationRatePct, 45);
  assert.equal(cohort.dataLabel, "synthetic_test");

  // Scenario G — Read-Only Financial Simulator
  const sim = simulateGrowthEconomics({
    monthlyVisitors: 2000,
    registrationConversionPct: 5,
    activationPct: 50,
    paidConversionPct: 10,
    avgSubscriptionUsd: 19,
    avgDirectServiceCostUsd: 4,
    marketingBudgetUsd: 50,
    affiliateCommissionPct: 10,
    referralRewardExpenseUsd: 0,
    monthlyChurnPct: 5,
  });
  assert.equal(sim.hypothetical, true);
  assert.equal(sim.mutatesLivePricing, false);
  assert.equal(sim.authorizesAdSpend, false);
  assert.equal(sim.newRegisteredUsers, 100);
  assert.equal(sim.newPayingCustomers, 10);
  assert.equal(sim.mrrAddedUsd, 190);

  // Testimonials never show unapproved or synthetic quotes publicly
  const testimonials = createTestimonialStore();
  testimonials.submitTestimonial({
    authorDisplay: "Synthetic Beta",
    roleLabel: "Creator",
    quote: "Sample quote",
    permissionGranted: true,
    isSyntheticTest: true,
  });
  assert.equal(testimonials.listPublicApproved().length, 0);

  // 30-Day Calendar, Positioning, Use Cases, Sitemap & Phase 14 RLS checks
  assert.equal(THIRTY_DAY_ORGANIC_CALENDAR.length, 30);
  assert.equal(CREATORFLOW_BRAND_POSITIONING.parentBrand, "ProdXStore");
  assert.equal(SEO_USE_CASE_TEMPLATES.length >= 4, true);

  const sitemap = readFileSync(resolve(ROOT, "public/sitemap.xml"), "utf8");
  assert.equal(sitemap.includes("/use-cases"), true);
  assert.equal(sitemap.includes("/blog"), true);

  const migrationSql = readFileSync(
    resolve(ROOT, "supabase/migrations/20261202000500_phase14_growth_marketing.sql"),
    "utf8",
  );
  assert.equal(migrationSql.includes("ENABLE ROW LEVEL SECURITY"), true);
  assert.equal(migrationSql.includes("referrer_user_id <> referred_user_id"), true);
});
