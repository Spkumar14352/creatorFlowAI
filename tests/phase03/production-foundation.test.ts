import test from "node:test";
import assert from "node:assert/strict";
import {
  InMemoryCreditLedger,
  MockEngineAdapter,
  ProductionJobQueue,
  assertSafeExternalMediaUrl,
  attachVisualMasterBranch,
  approveWorkflowCheckpoint,
  canDeleteAsset,
  completeWorkflowStep,
  createStandardVideoWorkflow,
  estimateProductionCost,
  failWorkflowStep,
  getEngineById,
  getReadyWorkflowSteps,
  listAllEngines,
  pauseWorkflow,
  resumeWorkflow,
  retryWorkflowStep,
  reuseCompletedAssetForStep,
  routeProductionEngine,
  toDbJobStatus,
  validateMediaAssetCandidate,
  type MediaAssetRecord,
  type RouterEnvironment,
} from "../../src/lib/production/index.ts";

const LOCAL_NO_GPU_OFFLINE_ENV: RouterEnvironment = {
  envPresent: {
    OPENROUTER_API_KEY: false,
    FAL_KEY: false,
    YOUTUBE_API_KEY: false,
    STT_PROVIDER: false,
    CRON_SECRET: false,
  },
  hasNvidiaGpu: false,
  availableVramGb: 0,
  hasFfmpeg: true,
  allowLiveExternalApis: false,
  allowMockEngines: true,
};

const CONFIGURED_LIVE_TEST_ENV: RouterEnvironment = {
  envPresent: {
    OPENROUTER_API_KEY: true,
    FAL_KEY: true,
  },
  hasNvidiaGpu: false,
  availableVramGb: 0,
  hasFfmpeg: true,
  allowLiveExternalApis: true,
  allowMockEngines: true,
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. Engine Registry & Intelligent Engine Router
// ─────────────────────────────────────────────────────────────────────────────

test("Engine Registry includes all 15 proposed native engines with truthful statuses", () => {
  const engines = listAllEngines();
  const nativeIds = engines.filter((e) => e.isNativeEngine).map((e) => e.id);
  assert.equal(nativeIds.length, 15);
  assert.ok(nativeIds.includes("flow-writer"));
  assert.ok(nativeIds.includes("flow-render"));
  assert.ok(nativeIds.includes("flow-motion"));
  // GPU engines must NOT claim local readiness without GPU
  assert.equal(getEngineById("flow-motion")?.implementationStatus, "planned");
  assert.equal(getEngineById("flow-writer")?.implementationStatus, "mock_only");
  assert.equal(getEngineById("flow-render")?.implementationStatus, "adapter_implemented");
});

test("Router: Native mode selects local/mock engines when eligible & supports EN/TE/HI", () => {
  for (const language of ["en", "te", "hi"]) {
    const decision = routeProductionEngine(
      {
        capability: "scriptwriting",
        productionMode: "native",
        qualityStrategy: "economy",
        language,
        userTier: "free",
      },
      LOCAL_NO_GPU_OFFLINE_ENV,
    );
    assert.equal(decision.ok, true);
    if (decision.ok) {
      assert.equal(decision.selectedEngine.id, "flow-writer");
      assert.equal(decision.isMock, true);
      assert.equal(decision.isExternalPaidApi, false);
    }
  }
});

test("Router: Native mode refuses unauthorized fallback to paid external API when hardware lacks GPU", () => {
  // Even if live external keys ARE present & enabled, Native Mode must NOT silently switch to fal.ai!
  const decision = routeProductionEngine(
    {
      capability: "video_generation",
      productionMode: "native",
      qualityStrategy: "full_cinematic",
      language: "en",
      userTier: "pro",
      allowPaidFallback: true,
    },
    CONFIGURED_LIVE_TEST_ENV,
  );
  assert.equal(decision.ok, false);
  if (!decision.ok) {
    assert.equal(decision.error.code, "hardware_insufficient");
    assert.match(decision.error.message, /Native Mode will not automatically switch to paid APIs/);
  }
});

test("Router: Smart Hybrid refuses paid fallback unless explicitly authorized & enforces budget", () => {
  const blocked = routeProductionEngine(
    {
      capability: "image_generation",
      productionMode: "smart_hybrid",
      qualityStrategy: "economy",
      language: "en",
      userTier: "creator",
      allowPaidFallback: false,
    },
    CONFIGURED_LIVE_TEST_ENV,
  );
  assert.equal(blocked.ok, false);
  if (!blocked.ok) {
    assert.equal(blocked.error.code, "unauthorized_fallback");
  }

  const allowed = routeProductionEngine(
    {
      capability: "image_generation",
      productionMode: "smart_hybrid",
      qualityStrategy: "hybrid_pro",
      language: "en",
      userTier: "creator",
      allowPaidFallback: true,
      maxBudgetCredits: 10,
      estimatedCreditsIfExternal: 2,
    },
    CONFIGURED_LIVE_TEST_ENV,
  );
  assert.equal(allowed.ok, true);
  if (allowed.ok) {
    assert.equal(allowed.selectedEngine.id, "external-fal-image");
    assert.equal(allowed.isExternalPaidApi, true);
  }
});

test("Router: Premium mode enforces subscription tier, missing config, and budget ceiling", () => {
  const tierFail = routeProductionEngine(
    {
      capability: "video_generation",
      productionMode: "premium_api",
      qualityStrategy: "full_cinematic",
      language: "en",
      userTier: "free", // fal video requires creator
      maxBudgetCredits: 500,
      estimatedCreditsIfExternal: 50,
    },
    CONFIGURED_LIVE_TEST_ENV,
  );
  assert.equal(tierFail.ok, false);
  if (!tierFail.ok) assert.equal(tierFail.error.code, "subscription_restricted");

  const budgetFail = routeProductionEngine(
    {
      capability: "video_generation",
      productionMode: "premium_api",
      qualityStrategy: "full_cinematic",
      language: "en",
      userTier: "creator",
      maxBudgetCredits: 20,
      estimatedCreditsIfExternal: 50,
    },
    CONFIGURED_LIVE_TEST_ENV,
  );
  assert.equal(budgetFail.ok, false);
  if (!budgetFail.ok) assert.equal(budgetFail.error.code, "budget_exceeded");

  const missingKeyFail = routeProductionEngine(
    {
      capability: "scriptwriting",
      productionMode: "premium_api",
      qualityStrategy: "hybrid_pro",
      language: "en",
      userTier: "creator",
    },
    LOCAL_NO_GPU_OFFLINE_ENV,
  );
  assert.equal(missingKeyFail.ok, false);
  if (!missingKeyFail.ok) assert.equal(missingKeyFail.error.code, "provider_not_configured");
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Cost Estimation & Financial Credit Integrity
// ─────────────────────────────────────────────────────────────────────────────

test("Cost Estimator: marks unknown pricing as unavailable (NEVER 0)", () => {
  const est = estimateProductionCost({
    modelId: "experimental/unpriced-preview",
    productionMode: "premium_api",
  });
  assert.equal(est.pricingStatus, "unavailable");
  assert.equal(est.userCreditCost, null);
  assert.equal(est.estimatedProviderUsd, null);

  const planned = estimateProductionCost({
    modelId: "flowmotion-wan-2-2",
    productionMode: "native",
  });
  assert.equal(planned.pricingStatus, "unavailable");
  assert.equal(planned.userCreditCost, null);
});

test("Cost Estimator: computes consistent multi-unit estimates & 0-credit draft", () => {
  const draftEst = estimateProductionCost({
    modelId: "google/gemini-2.5-flash",
    productionMode: "premium_api",
    isDraftOnly: true,
  });
  assert.equal(draftEst.pricingStatus, "known");
  assert.equal(draftEst.userCreditCost, 0);

  const imgEst = estimateProductionCost({
    modelId: "flux-schnell",
    productionMode: "premium_api",
    imageCount: 4,
  });
  assert.equal(imgEst.pricingStatus, "known");
  assert.ok((imgEst.userCreditCost ?? 0) >= 3);
});

test("Credit Ledger: concurrent reservations cannot overspend; settlement & refund idempotent", async () => {
  const ledger = new InMemoryCreditLedger({ userA: 10 });

  // Fire 5 concurrent reservations of 4 credits each -> max 2 can succeed (8 <= 10), 3 must fail!
  const results = await Promise.all(
    [1, 2, 3, 4, 5].map((n) =>
      ledger.reserve({
        userId: "userA",
        amount: 4,
        action: "test_concurrent",
        idempotencyKey: `conc_${n}`,
      }),
    ),
  );
  const successes = results.filter((r) => r.ok);
  const failures = results.filter((r) => !r.ok);
  assert.equal(successes.length, 2);
  assert.equal(failures.length, 3);
  assert.equal(ledger.getBalance("userA"), 2);

  // Duplicate idempotency key returns existing reservation without deducting again
  const dup = await ledger.reserve({
    userId: "userA",
    amount: 4,
    action: "test_concurrent",
    idempotencyKey: "conc_1",
  });
  assert.equal(dup.ok, true);
  if (dup.ok) assert.equal(dup.reused, true);
  assert.equal(ledger.getBalance("userA"), 2);

  // Duplicate settlement does not charge twice
  const firstLedgerId = successes[0].ok ? successes[0].ledgerId : "";
  const s1 = await ledger.settle(firstLedgerId);
  const s2 = await ledger.settle(firstLedgerId);
  assert.equal(s1.ok, true);
  assert.equal(s1.alreadySettled, false);
  assert.equal(s2.alreadySettled, true);

  // Refund second reservation restores balance cleanly (2 -> 6)
  const secondLedgerId = successes[1].ok ? successes[1].ledgerId : "";
  const ref = await ledger.refund(secondLedgerId, "job_failed");
  assert.equal(ref.ok, true);
  assert.equal(ref.refundedCredits, 4);
  assert.equal(ledger.getBalance("userA"), 6);
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Production Job Queue Lifecycle, Retries, Stale Recovery & Cancel
// ─────────────────────────────────────────────────────────────────────────────

test("Job Queue: idempotency, worker concurrency limit, stale lease recovery & cancel refund", async () => {
  const ledger = new InMemoryCreditLedger({ u1: 20 });
  const queue = new ProductionJobQueue(ledger, { maxConcurrentPerUser: 1 });
  const flowWriter = getEngineById("flow-writer")!;
  const adapter = new MockEngineAdapter(flowWriter);

  // Submit 2 jobs + 1 duplicate
  const j1 = await queue.submit({
    userId: "u1",
    category: "scriptwriting",
    provider: flowWriter.provider,
    model: flowWriter.model,
    engineId: flowWriter.id,
    request: { kind: "text", prompt: "Build plan 1", language: "te" },
    idempotencyKey: "idem_1",
    estimatedCredits: 5,
  }, 1000);
  const j1Dup = await queue.submit({
    userId: "u1",
    category: "scriptwriting",
    provider: flowWriter.provider,
    model: flowWriter.model,
    engineId: flowWriter.id,
    request: { kind: "text", prompt: "Build plan 1", language: "te" },
    idempotencyKey: "idem_1",
    estimatedCredits: 5,
  }, 1001);
  assert.equal(j1.ok && j1Dup.ok && j1Dup.reused, true);
  assert.equal(ledger.getBalance("u1"), 15);

  const j2 = await queue.submit({
    userId: "u1",
    category: "scriptwriting",
    provider: flowWriter.provider,
    model: flowWriter.model,
    engineId: flowWriter.id,
    request: { kind: "text", prompt: "Build plan 2", language: "hi" },
    idempotencyKey: "idem_2",
    estimatedCredits: 5,
  }, 1002);
  assert.equal(j2.ok, true);
  assert.equal(ledger.getBalance("u1"), 10);

  // Claim #1 succeeds, Claim #2 blocked by maxConcurrentPerUser=1
  const c1 = queue.claimNextJob("worker-1", 5000, 1010);
  const c2Blocked = queue.claimNextJob("worker-2", 5000, 1010);
  assert.ok(c1);
  assert.equal(c2Blocked, null);

  // Simulate stale lease expiry at t=7000 -> recovers c1 into retrying
  const recovered = await queue.recoverStaleJobs(7000);
  assert.equal(recovered.length, 1);
  assert.equal(recovered[0].state, "retrying");
  assert.equal(toDbJobStatus(recovered[0].state), "queued");

  // Re-claim after backoff -> run uncertain completion -> blocks retry!
  const reClaimed = queue.claimNextJob("worker-2", 5000, 9000);
  assert.ok(reClaimed);
  const uncertainDone = await queue.executeClaimedJob(reClaimed.id, adapter, {
    simulation: "uncertain",
    now: 9100,
  });
  assert.equal(uncertainDone.state, "failed");
  assert.equal(uncertainDone.uncertainCompletion, true);

  // Cancel job 2 -> refunds reserved 5 credits cleanly
  if (j2.ok) {
    const cancelRes = await queue.cancelJob(j2.job.id, "u1");
    assert.equal(cancelRes.cancelled, true);
    assert.equal(queue.getJob(j2.job.id)?.state, "cancelled");
    assert.equal(ledger.getBalance("u1"), 15);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Workflow Orchestration, Human Approval Checkpoints & Raw Visual Master
// ─────────────────────────────────────────────────────────────────────────────

test("Workflow DAG: dependency enforcement, parallel tasks, approval gates, pause/resume & Raw Visual Master", () => {
  const wf = createStandardVideoWorkflow({
    userId: "u1",
    projectId: "proj-1",
    title: "Multilingual AI Tips",
    productionMode: "native",
    qualityStrategy: "economy",
    language: "en",
  });

  // Only `script` is ready first (`research` was skipped)
  assert.deepEqual(
    getReadyWorkflowSteps(wf).map((s) => s.stepId),
    ["script"],
  );

  // Cannot complete storyboard before script is approved
  assert.throws(() => completeWorkflowStep(wf, "storyboard", ["asset_sb"]), /has not finished yet/);

  // Complete script -> pauses at script approval checkpoint
  completeWorkflowStep(wf, "script", ["asset_script_v1"]);
  assert.equal(wf.status, "awaiting_approval");
  assert.throws(() => completeWorkflowStep(wf, "storyboard", ["asset_sb"]), /has not finished yet/);

  // Approve checkpoint -> completes storyboard -> parallel branches (images + voiceover) ready!
  approveWorkflowCheckpoint(wf, "script", "u1");
  completeWorkflowStep(wf, "storyboard", ["asset_sb"]);
  const parallelReady = getReadyWorkflowSteps(wf).map((s) => s.stepId).sort();
  assert.deepEqual(parallelReady, ["images", "voiceover"]);

  // Fail images step -> recover via retry
  failWorkflowStep(wf, "images", "Transient error");
  assert.equal(wf.status, "failed");
  retryWorkflowStep(wf, "images");
  assert.equal(wf.status, "running");

  // Pause & Resume preserve state
  pauseWorkflow(wf);
  assert.equal(wf.status, "paused");
  assert.deepEqual(getReadyWorkflowSteps(wf), []);
  resumeWorkflow(wf);
  assert.equal(wf.status, "running");

  // Complete remaining steps + reuse completed asset for thumbnail
  completeWorkflowStep(wf, "images", ["asset_raw_master_img"], { asRawVisualMaster: true });
  completeWorkflowStep(wf, "voiceover", ["asset_vo_en"]);
  completeWorkflowStep(wf, "audio_mix", ["asset_mix_en"]);
  completeWorkflowStep(wf, "subtitles", ["asset_vtt_en"]);
  reuseCompletedAssetForStep(wf, "thumbnail", "asset_thumb_reused");

  // Render hits mandatory Human Approval gate before publishing
  completeWorkflowStep(wf, "render", ["asset_render_en"]);
  assert.equal(wf.status, "awaiting_approval");

  // Reusable Raw Visual Master produces Telugu & Hindi branches without regenerating visuals!
  const teBranch = attachVisualMasterBranch(wf, {
    branchId: "br_te",
    language: "te",
    rawVisualMasterAssetId: "asset_raw_master_img",
    narrationAssetId: "asset_vo_te",
    subtitleAssetId: "asset_vtt_te",
    bgmAssetId: null,
    sfxAssetIds: [],
    brandingOverlayRef: "brand-v1",
    finalRenderAssetId: null,
    targetDurationSec: 62,
    visualDurationSec: 60,
  });
  assert.equal(teBranch.syncStrategy, "extend_hold");

  const hiBranch = attachVisualMasterBranch(wf, {
    branchId: "br_hi",
    language: "hi",
    rawVisualMasterAssetId: "asset_raw_master_img",
    narrationAssetId: "asset_vo_hi",
    subtitleAssetId: "asset_vtt_hi",
    bgmAssetId: null,
    sfxAssetIds: [],
    brandingOverlayRef: "brand-v1",
    finalRenderAssetId: null,
    targetDurationSec: 60,
    visualDurationSec: 60,
  });
  assert.equal(hiBranch.syncStrategy, "matched");
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Media Validation, Ownership Reference Protection & SSRF
// ─────────────────────────────────────────────────────────────────────────────

test("Media Assets: rejects invalid/zero-byte/token-URLs, blocks deleting referenced assets, blocks SSRF", () => {
  const badToken = validateMediaAssetCandidate({
    assetType: "final_render",
    mimeType: "video/mp4",
    byteSize: 1024,
    storagePath: "https://example.com/file.mp4?token=secret",
  });
  assert.equal(badToken.valid, false);

  const zeroBytes = validateMediaAssetCandidate({
    assetType: "generated_image",
    mimeType: "image/png",
    byteSize: 0,
    storagePath: "renders/u1/img.png",
  });
  assert.equal(zeroBytes.valid, false);

  const master: MediaAssetRecord = {
    assetId: "ast_master",
    ownerId: "u1",
    workspaceId: null,
    projectId: "proj1",
    sceneId: null,
    assetType: "raw_visual_master",
    storageBucket: "renders",
    storagePath: "u1/proj1/master.mp4",
    mimeType: "video/mp4",
    byteSize: 500_000,
    width: 1920,
    height: 1080,
    durationSec: 30,
    engineId: "flow-render",
    modelId: "flowrender-ffmpeg-cpu",
    licenseInfo: "internal",
    version: 1,
    parentAssetIds: [],
    referencedByAssetIds: ["ast_final_te"],
    isOriginalSource: true,
    createdAt: new Date().toISOString(),
  };
  const derived: MediaAssetRecord = {
    ...master,
    assetId: "ast_final_te",
    assetType: "final_render",
    parentAssetIds: ["ast_master"],
    referencedByAssetIds: [],
    isOriginalSource: false,
  };
  assert.equal(canDeleteAsset(master, "u1", [master, derived]).allowed, false);
  assert.equal(canDeleteAsset(derived, "otherUser", [master, derived]).allowed, false);
  assert.equal(canDeleteAsset(derived, "u1", [master, derived]).allowed, true);

  // SSRF checks
  assert.throws(() => assertSafeExternalMediaUrl("http://localhost:8080/secret"));
  assert.throws(() => assertSafeExternalMediaUrl("https://169.254.169.254/latest/meta-data"));
  assert.throws(() => assertSafeExternalMediaUrl("https://127.0.0.1/test.mp4"));
  assert.throws(() => assertSafeExternalMediaUrl("https://192.168.1.5/file.png"));
  assert.equal(assertSafeExternalMediaUrl("https://cdn.example.com/sample.mp4").hostname, "cdn.example.com");
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. End-to-End Phase 03 Acceptance Scenario (§27)
// ─────────────────────────────────────────────────────────────────────────────

test("E2E Acceptance Scenario (§27): project -> router -> estimate -> queue -> validate -> settle -> approval pause", async () => {
  const ledger = new InMemoryCreditLedger({ creator1: 50 });
  const queue = new ProductionJobQueue(ledger);

  // 1. User selects Native mode + Economy strategy -> cost estimate & router check
  const est = estimateProductionCost({
    modelId: "flowwriter-mock",
    productionMode: "native",
    qualityStrategy: "economy",
    contentType: "long_video",
    durationSec: 60,
    language: "te",
  });
  assert.equal(est.pricingStatus, "known");
  assert.equal(est.userCreditCost, 0);

  const decision = routeProductionEngine(
    {
      capability: "scriptwriting",
      productionMode: "native",
      qualityStrategy: "economy",
      language: "te",
      userTier: "creator",
    },
    LOCAL_NO_GPU_OFFLINE_ENV,
  );
  assert.equal(decision.ok, true);
  if (!decision.ok) return;

  // 2. Create workflow + submit job cleanly
  const wf = createStandardVideoWorkflow({
    userId: "creator1",
    projectId: "proj-e2e-1",
    title: "Telugu Creator E2E",
    productionMode: "native",
    qualityStrategy: "economy",
    language: "te",
  });
  const adapter = new MockEngineAdapter(decision.selectedEngine);
  const submitted = await queue.submit({
    userId: "creator1",
    projectId: wf.projectId,
    category: "scriptwriting",
    provider: decision.selectedEngine.provider,
    model: decision.selectedModelId,
    engineId: decision.selectedEngine.id,
    request: { kind: "text", prompt: "Create Telugu AI Creator Script", language: "te" },
    idempotencyKey: `e2e_${wf.workflowId}_script`,
    estimatedCredits: 2, // simulate test credit reservation & settlement
  });
  assert.equal(submitted.ok, true);
  if (!submitted.ok) return;
  assert.equal(ledger.getBalance("creator1"), 48);

  // 3. Claim & execute with output validation & hold at approval checkpoint
  const claimed = queue.claimNextJob("local-worker");
  assert.ok(claimed);
  const executed = await queue.executeClaimedJob(claimed.id, adapter, {
    requireApprovalAfterOutput: true,
    validateOutput: (out) => ({ valid: Boolean(out.text && out.text.length > 0) }),
  });
  assert.equal(executed.state, "awaiting_approval");

  // 4. Record validated asset & pause workflow at Human Approval gate
  const assetCheck = validateMediaAssetCandidate({
    assetType: "subtitle",
    mimeType: "application/json",
    byteSize: executed.output?.byteSize ?? 0,
    storagePath: `renders/creator1/${wf.projectId}/script.json`,
  });
  assert.equal(assetCheck.valid, true);

  completeWorkflowStep(wf, "script", [`ast_${executed.id}`]);
  assert.equal(wf.status, "awaiting_approval");

  // 5. Human approves -> complete job & settle reserved credits
  approveWorkflowCheckpoint(wf, "script", "creator1");
  const finalJob = await queue.completeAndSettle(executed.id);
  assert.equal(finalJob.state, "completed");
  assert.equal(finalJob.settledCredits, 2);
  assert.equal(ledger.getBalance("creator1"), 48);
});
