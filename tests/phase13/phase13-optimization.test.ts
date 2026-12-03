import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import {
  createErrorIntelligenceRegistry,
  evaluateFeatureConfigHealth,
  redactSensitiveTelemetry,
} from "../../src/lib/production/error-intelligence.ts";
import { createSupportTicketStore } from "../../src/lib/production/public-experience.ts";
import {
  buildStudioCarryoverDefaults,
  createAiQualityLedger,
  createScopedGenerationCache,
  detectUnsupportedFactualClaims,
  regenerateScriptSceneSelectively,
  validateCapabilityAwareMediaSettings,
  validateRegionalLocalizationQuality,
} from "../../src/lib/production/ai-optimization.ts";
import { createInitialScriptDocument } from "../../src/lib/production/studio-models.ts";
import {
  addClip,
  auditTimelineIntegrity,
  buildTimelineLazyProxyPlan,
  createTimelineComposition,
  defaultClipTransform,
} from "../../src/lib/production/flow-editor.ts";
import {
  assessRenderWorkerDeployment,
  RENDER_ENCODING_PRESETS,
} from "../../src/lib/production/flow-render.server.ts";
import { routeProductionEngine } from "../../src/lib/production/engine-router.ts";

const ROOT = resolve(process.cwd());

test("§7 Error Intelligence groups repeats, redacts secrets & isolates expected 401/403 blocks", () => {
  const reg = createErrorIntelligenceRegistry({ environment: "production" });
  const r1 = reg.recordError({
    category: "pricing_retrieval",
    affectedRoute: "/pricing",
    affectedFeature: "public_pricing",
    message: "Failed with Bearer eyJhbGciOiJIUzI1NiJ9.abc.xyz and rzp_live_SECRET123",
    upstreamStatus: 500,
    requestId: "req_1",
  });
  reg.recordError({
    category: "pricing_retrieval",
    affectedRoute: "/pricing",
    affectedFeature: "public_pricing",
    message: "Failed with Bearer eyJhbGciOiJIUzI1NiJ9.other.sig and rzp_live_OTHER999",
    upstreamStatus: 500,
    requestId: "req_2",
  });
  reg.recordError({
    category: "auth_failure",
    affectedRoute: "/billing",
    affectedFeature: "session_guard",
    message: "Unauthorized anonymous access blocked cleanly",
    upstreamStatus: 401,
  });

  assert.equal(r1.safeMessage.includes("eyJ"), false);
  assert.equal(r1.safeMessage.includes("rzp_live_"), false);
  assert.equal(redactSensitiveTelemetry("sb_secret_12345"), "[REDACTED]");

  const grouped = reg.listGrouped();
  const pricingErr = grouped.find((g) => g.affectedRoute === "/pricing");
  const authBlock = grouped.find((g) => g.affectedRoute === "/billing");
  assert.ok(pricingErr);
  assert.equal(pricingErr.frequency, 2);
  assert.equal(pricingErr.isExpectedAuthFailure, false);
  assert.ok(authBlock);
  assert.equal(authBlock.category, "expected_auth_block");
  assert.equal(authBlock.isExpectedAuthFailure, true);

  const summary = reg.summarizeDiagnostics();
  assert.equal(summary.defectGroupsOpen, 1);
  assert.equal(summary.expectedAuthBlocksCount, 1);
});

test("§8 Public pricing config stays isolated from AI/worker keys & pricing errorBoundary recovers gracefully", () => {
  const health = evaluateFeatureConfigHealth({
    VITE_SUPABASE_URL: true,
    VITE_SUPABASE_PUBLISHABLE_KEY: true,
    OPENROUTER_API_KEY: false,
    FAL_KEY: false,
    RENDER_WORKER_URL: false,
  });
  const pubPricing = health.find((m) => m.moduleId === "public_pricing");
  const aiText = health.find((m) => m.moduleId === "ai_text_studio");
  assert.ok(pubPricing);
  assert.equal(pubPricing.healthy, true);
  assert.equal(pubPricing.checkoutMustBlockOnFailure, true);
  assert.equal(pubPricing.inventedFallbackPricesAllowed, false);
  assert.ok(aiText);
  assert.equal(aiText.healthy, false);

  const pricingSrc = readFileSync(resolve(ROOT, "src/routes/pricing.tsx"), "utf8");
  assert.equal(pricingSrc.includes("Pricing Catalog Temporarily Unavailable"), true);
  assert.equal(pricingSrc.includes("Retry Pricing Load"), true);
  assert.equal(pricingSrc.includes("<PublicShell>"), true);
});

test("§9 Feedback system avoids fabricated customer entries & enforces admin classification RBAC", () => {
  const store = createSupportTicketStore();
  assert.equal(store.listAllTicketsForAdmin({ isAdmin: true }).length, 0);

  const res = store.submitTicket({
    ownerUserId: "user_beta_1",
    category: "subtitle_issue",
    affectedFeature: "subtitles",
    subject: "Telugu line wraps mid-word",
    description: "In Scene 03 Telugu subtitle wraps awkwardly at 720p.",
    projectRef: "proj_te_01",
    jobRef: "job_99",
    isSyntheticTest: true,
  });
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.ticket.isSyntheticTest, true);
  assert.equal(store.listTicketsForUser("other_user").length, 0);

  const denied = store.classifyTicket(
    { isAdmin: false },
    { ticketId: res.ticket.ticketId, classification: "functional_problem" },
  );
  assert.equal(denied.ok, false);

  const triaged = store.classifyTicket(
    { isAdmin: true },
    {
      ticketId: res.ticket.ticketId,
      classification: "ai_quality_issue",
      status: "triaged",
      resolutionNotes: "Queued Telugu segmentation tuning",
    },
  );
  assert.equal(triaged.ok, true);
  if (triaged.ok) {
    assert.equal(triaged.ticket.adminClassification, "ai_quality_issue");
    assert.equal(triaged.ticket.status, "triaged");
  }
});

test("§§10–14 Journey defaults, non-fabricated AI quality ledger, selective script edit, EN/TE/HI localization & media strategy", () => {
  const carryover = buildStudioCarryoverDefaults({ projectId: "proj_1", language: "te", qualityStrategy: "economy" });
  assert.equal(carryover.autoTriggerPaidAi, false);

  const ledger = createAiQualityLedger();
  ledger.recordEvaluation({
    engineId: "scriptwriting",
    provider: "openrouter",
    modelId: "google/gemini-2.5-flash",
    modelVersion: "2.5",
    promptTemplateVersion: "scene-v2.2",
    language: "te",
    outputFormat: "json",
    technicalValidationPassed: true,
    technicalIssues: [],
    userRating: null,
    humanReviewed: false,
    regenerationCount: 0,
    processingMs: 1200,
    estimatedMicroUsd: 450,
    actualMicroUsd: null,
  });
  const summary = ledger.summarizeEngine("scriptwriting");
  assert.equal(summary.technicalPassRatePct, 100);
  assert.equal(summary.avgVoluntaryRating, null);
  assert.equal(summary.subjectiveScoreFabricated, false);

  const scriptDoc = createInitialScriptDocument({
    projectId: "proj_1",
    title: "Telugu Story",
    primaryLanguage: "te",
  });
  scriptDoc.approvedVersionId = scriptDoc.versions[0]?.versionId ?? null;
  const regen = regenerateScriptSceneSelectively(scriptDoc, {
    targetSceneId: scriptDoc.scenes[0].id,
    newNarration: "2026 లో AI ఉత్పాదకత 45% పెరిగింది.",
  });
  assert.equal(regen.blockedApproved, true);
  assert.equal(regen.claimWarnings.length > 0, true);
  assert.equal(detectUnsupportedFactualClaims("Stats jumped 80% [1]").hasUnsupportedNumericClaims, false);

  const unreviewed = validateRegionalLocalizationQuality({
    sourceText: "CreatorFlowAI study [1]",
    localizedText: "CreatorFlowAI అధ్యయనం [1]",
    targetLanguage: "te",
    subtitleDurationSec: 5,
    humanReviewed: false,
  });
  assert.equal(unreviewed.technicalChecksPassed, true);
  assert.equal(unreviewed.productionReady, false);

  const reviewed = validateRegionalLocalizationQuality({
    sourceText: "CreatorFlowAI study [1]",
    localizedText: "CreatorFlowAI అధ్యయనం [1]",
    targetLanguage: "te",
    subtitleDurationSec: 5,
    humanReviewed: true,
  });
  assert.equal(reviewed.productionReady, true);

  const upgradeBlocked = validateCapabilityAwareMediaSettings({
    modelId: "fal-ai/flux/schnell",
    aspectRatio: "16:9",
    requestedStrategy: "full_cinematic",
    approvedMaxStrategy: "economy",
  });
  assert.equal(upgradeBlocked.valid, false);
  assert.equal(upgradeBlocked.silentStrategyUpgradePrevented, true);
});

test("§§15–18 FlowEditor disclosure & proxy plan, FlowRender worker readiness, scoped cache & evidence-based router", () => {
  let comp = createTimelineComposition({ id: "cmp_13", projectId: "proj_1", title: "Phase 13 Proxy Test" });
  const videoTrack = comp.tracks.find((t) => t.kind === "video")!;
  for (let i = 0; i < 6; i += 1) {
    comp = addClip(comp, {
      id: `clip_${i + 1}`,
      trackId: videoTrack.id,
      kind: "video",
      label: `Scene ${i + 1}`,
      sourceKind: "image",
      sourcePath: `/media/s${i + 1}.png`,
      startMs: i * 3000,
      durationMs: 3000,
      transform: { ...defaultClipTransform(), speed: i === 0 ? 1.5 : 1 },
    });
  }
  const audit = auditTimelineIntegrity(comp);
  assert.equal(audit.unsupportedEffectWarnings.length >= 1, true);

  const proxyPlan = buildTimelineLazyProxyPlan(comp, 0, 3);
  assert.equal(proxyPlan.activeFullResClipIds.length, 3);
  assert.equal(proxyPlan.lazyProxyClipIds.length, 3);
  assert.equal(proxyPlan.preservesOriginalMedia, true);

  assert.equal(RENDER_ENCODING_PRESETS.preview_fast.reducedQualityForSpeed, true);
  assert.equal(
    assessRenderWorkerDeployment({ vercelRuntime: true, localFfmpegAvailable: true }).productionReady,
    false,
  );
  assert.equal(
    assessRenderWorkerDeployment({
      vercelRuntime: true,
      renderWorkerUrl: "https://worker.prodxstore.com",
      renderWorkerToken: "tok_1234567890abcdef",
      localFfmpegAvailable: false,
    }).productionReady,
    true,
  );

  const cache = createScopedGenerationCache();
  cache.set({
    userId: "user_a",
    engineId: "flow-writer",
    modelId: "google/gemini-2.5-flash",
    language: "te",
    promptSignature: "hooks for youtube",
    estimatedCostMicroUsd: 1500,
    value: { title: "Private Hook" },
  });
  assert.equal(
    cache.get({
      requestingUserId: "user_b",
      engineId: "flow-writer",
      modelId: "google/gemini-2.5-flash",
      language: "te",
      promptSignature: "hooks for youtube",
    }).hit,
    false,
  );
  assert.equal(
    cache.get({
      requestingUserId: "user_a",
      engineId: "flow-writer",
      modelId: "google/gemini-2.5-flash",
      language: "te",
      promptSignature: "hooks for youtube",
    }).hit,
    true,
  );
  assert.equal(cache.getAvoidedSpendMicroUsd(), 1500);

  const routed = routeProductionEngine(
    {
      capability: "scriptwriting",
      productionMode: "smart_hybrid",
      qualityStrategy: "economy",
      language: "te",
      userTier: "starter",
      allowPaidFallback: true,
      maxBudgetCredits: 10,
    },
    {
      envPresent: { OPENROUTER_API_KEY: true },
      hasNvidiaGpu: false,
      availableVramGb: 0,
      hasFfmpeg: true,
      allowLiveExternalApis: true,
      allowMockEngines: true,
      engineFailureRates: { "flow-writer-ollama": 0.4 },
      historicalCostMicroUsd: { "openrouter-llm": 500 },
    },
  );
  assert.equal(routed.ok, true);
});
