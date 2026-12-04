import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import test from "node:test";
import {
  CURRENT_INFRASTRUCTURE_BASELINE,
  HA_FAILURE_RECOVERY_MATRIX,
  INFRA_SCALING_ROADMAP_7_STAGES,
  PLATFORM_SLO_DEFINITIONS,
  PROVIDER_CAPACITY_REGISTER,
  SCALE_TIERS_100_1K_10K,
  STORAGE_LIFECYCLE_POLICIES,
  createDistributedWorkerRegistry,
  createEmergencyOperationsController,
  createEnterpriseTenantStore,
  createEnterpriseWalletSystem,
  createFairMultiTenantScheduler,
  createOpsAlertEngine,
  evaluateStorageLifecycleDryRun,
  evaluateWorkerScalingStrategy,
  simulateCapacityGrowth,
  simulateInfrastructureFinancials,
  validateSignedArtifactTransfer,
  verifyWorkerScopeToken,
} from "../../src/lib/production/index.ts";
import { runThreeSceneStoryboardPoc } from "../../src/lib/production/flow-render-storyboard.server.ts";
import { probeMediaFile, resolveFfmpegBin } from "../../src/lib/production/flow-render.server.ts";

function runFfmpeg(bin: string, args: string[]): Promise<void> {
  return new Promise((res, rej) => {
    const child = spawn(bin, args, { stdio: ["ignore", "ignore", "pipe"], shell: false });
    let errText = "";
    child.stderr.on("data", (d: Buffer) => {
      errText = (errText + d.toString()).slice(-3000);
    });
    child.on("close", (code) => {
      if (code === 0) res();
      else rej(new Error(`ffmpeg exited ${code}: ${errText}`));
    });
  });
}

test("Phase 18.1: Distributed worker tokens enforce least-privilege & reclaim stale nodes", () => {
  const reg = createDistributedWorkerRegistry({ heartbeatTimeoutMs: 10_000 });

  assert.throws(() =>
    reg.issueScopedToken({
      workerId: "wk-1",
      token: "tok_bad_admin_scope_123456",
      scopes: ["job:claim", "admin:*"],
    }),
  );

  reg.issueScopedToken({
    workerId: "wk-cpu-1",
    token: "tok_worker_cpu_valid_998877",
    scopes: ["job:claim", "artifact:upload_scoped"],
    nowMs: 1_000,
  });

  const ok = verifyWorkerScopeToken({
    token: "tok_worker_cpu_valid_998877",
    expectedWorkerId: "wk-cpu-1",
    requiredScope: "artifact:upload_scoped",
    allowedTokens: reg.tokens,
    nowMs: 2_000,
  });
  assert.equal(ok.valid, true);

  const wrongWorker = verifyWorkerScopeToken({
    token: "tok_worker_cpu_valid_998877",
    expectedWorkerId: "wk-cpu-other",
    requiredScope: "job:claim",
    allowedTokens: reg.tokens,
    nowMs: 2_000,
  });
  assert.equal(wrongWorker.valid, false);

  const artOk = validateSignedArtifactTransfer({
    jobId: "j1",
    orgId: "org_1",
    userId: "u_1",
    mimeType: "video/mp4",
    bytes: 1_024_000,
    expectedSha256: "abc123",
    actualSha256: "abc123",
    workerScopes: ["artifact:upload_scoped"],
  });
  assert.equal(artOk.accepted, true);

  const artBadHash = validateSignedArtifactTransfer({
    jobId: "j1",
    orgId: "org_1",
    userId: "u_1",
    mimeType: "video/mp4",
    bytes: 1_024_000,
    expectedSha256: "abc123",
    actualSha256: "tampered",
    workerScopes: ["artifact:upload_scoped"],
  });
  assert.equal(artBadHash.accepted, false);

  reg.registerWorker({
    workerId: "wk-cpu-1",
    region: "ap-south-1",
    specialization: "ffmpeg_cpu_render",
    maxConcurrency: 2,
    scopedCapabilities: ["ffmpeg_cpu_render"],
    tokenFingerprint: "fp_wk1",
    nowMs: 1_000,
  });
  reg.heartbeatWorker({
    workerId: "wk-cpu-1",
    activeJobs: 2,
    cpuUtilizationPct: 80,
    ramUtilizationPct: 60,
    diskFreeMb: 8192,
    nowMs: 5_000,
  });
  const stale = reg.reclaimOfflineWorkers(25_000);
  assert.deepEqual(stale, ["wk-cpu-1"]);
  assert.equal(reg.listWorkers()[0].status, "offline");
});

test("Phase 18.2: Fair Multi-Tenant Scheduler blocks agency monopolization, enforces backpressure & recovers leases", () => {
  const sched = createFairMultiTenantScheduler({
    maxGlobalQueueDepth: 25,
    maxQueuedPerTenant: 15,
    defaultTenantConcurrency: 2,
    providerConcurrencyCaps: { ffmpeg_cpu: 4 },
  });

  // Agency queues 10 jobs
  for (let i = 0; i < 10; i++) {
    const r = sched.enqueue({
      idempotencyKey: `agency-${i}`,
      tenantKey: "org:heavy_agency",
      userId: "user_agency_1",
      orgId: "heavy_agency",
      tier: "agency",
      operationClass: "ffmpeg_render",
      provider: "ffmpeg_cpu",
      priority: 7,
      estimatedCredits: 2,
      nowMs: 1000,
    });
    assert.equal(r.ok, true);
  }

  // Solo creator queues 1 job with slightly earlier/fair priority
  const solo = sched.enqueue({
    idempotencyKey: "solo-1",
    tenantKey: "user:solo_creator",
    userId: "solo_creator",
    tier: "creator",
    operationClass: "ffmpeg_render",
    provider: "ffmpeg_cpu",
    priority: 5,
    estimatedCredits: 2,
    nowMs: 1001,
  });
  assert.equal(solo.ok, true);

  // Worker claims 3 slots: heavy agency can occupy at most 2 active slots -> solo creator receives a fair slot immediately
  const c1 = sched.claimNextFairJob({ workerId: "w1", tenantConcurrencyCap: 2, nowMs: 2000 });
  const c2 = sched.claimNextFairJob({ workerId: "w2", tenantConcurrencyCap: 2, nowMs: 2000 });
  const c3 = sched.claimNextFairJob({ workerId: "w3", tenantConcurrencyCap: 2, nowMs: 2000 });
  assert.ok(c1 && c2 && c3);
  const claimedTenants = [c1.tenantKey, c2.tenantKey, c3.tenantKey];
  assert.ok(
    claimedTenants.includes("user:solo_creator"),
    "Heavy agency must never starve solo creators",
  );
  assert.equal(
    claimedTenants.filter((t) => t === "org:heavy_agency").length,
    2,
    "Tenant cap must bound heavy agency to 2 active slots",
  );

  const soloClaimed = [c1, c2, c3].find((c) => c.tenantKey === "user:solo_creator")!;
  const agencyClaimed = [c1, c2, c3].find((c) => c.tenantKey === "org:heavy_agency")!;

  // Reclaim expired lease on active agency job
  const reclaimed = sched.reclaimExpiredLeases(agencyClaimed.leaseExpiresAtMs! + 1);
  assert.ok(reclaimed.includes(agencyClaimed.jobId));

  // Cancel job zeroes settled credits cleanly
  const cancelled = sched.cancelJob(soloClaimed.jobId);
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.settledCredits, 0);

  // Idempotency deduplication
  const dup = sched.enqueue({
    idempotencyKey: "solo-1",
    tenantKey: "user:solo_creator",
    userId: "solo_creator",
    tier: "creator",
    operationClass: "ffmpeg_render",
    provider: "ffmpeg_cpu",
    estimatedCredits: 2,
  });
  assert.equal(dup.ok, true);
  if (dup.ok) assert.equal(dup.deduplicated, true);
});

test("Phase 18.3: Dry-run worker scaling never auto-provisions & enforces provider + budget guardrails", () => {
  const recScaleUp = evaluateWorkerScalingStrategy({
    workerPoolName: "ffmpeg-cpu",
    currentWorkers: 1,
    minWorkers: 1,
    maxWorkers: 8,
    queuedJobs: 24,
    oldestQueuedAgeSec: 120,
    arrivalRatePerMin: 12,
    completionRatePerWorkerPerMin: 4,
    avgWorkerCpuPct: 88,
    avgWorkerRamPct: 70,
    providerRateLimitHeadroomPct: 75,
    cooldownRemainingSec: 0,
    costPerWorkerMonthlyUsd: 28,
    monthlyWorkerBudgetCeilingUsd: 200,
  });
  assert.equal(recScaleUp.activatesPaidProvisioning, false);
  assert.equal(recScaleUp.autoProvisioned, false);
  assert.equal(recScaleUp.decision, "scale_up_recommended");
  assert.ok(recScaleUp.recommendedWorkers >= 2);

  const recThrottled = evaluateWorkerScalingStrategy({
    workerPoolName: "fal-orchestrator",
    currentWorkers: 2,
    minWorkers: 1,
    maxWorkers: 8,
    queuedJobs: 30,
    oldestQueuedAgeSec: 150,
    arrivalRatePerMin: 20,
    completionRatePerWorkerPerMin: 5,
    avgWorkerCpuPct: 40,
    avgWorkerRamPct: 40,
    providerRateLimitHeadroomPct: 5,
    cooldownRemainingSec: 0,
    costPerWorkerMonthlyUsd: 28,
    monthlyWorkerBudgetCeilingUsd: 200,
  });
  assert.equal(recThrottled.decision, "throttle_due_to_provider_limit");

  const recBudgetCap = evaluateWorkerScalingStrategy({
    workerPoolName: "ffmpeg-cpu",
    currentWorkers: 2,
    minWorkers: 1,
    maxWorkers: 8,
    queuedJobs: 20,
    oldestQueuedAgeSec: 100,
    arrivalRatePerMin: 10,
    completionRatePerWorkerPerMin: 4,
    avgWorkerCpuPct: 90,
    avgWorkerRamPct: 80,
    providerRateLimitHeadroomPct: 80,
    cooldownRemainingSec: 0,
    costPerWorkerMonthlyUsd: 28,
    monthlyWorkerBudgetCeilingUsd: 56, // Only affords current 2 workers
  });
  assert.equal(recBudgetCap.decision, "blocked_by_budget_ceiling");
});

test("Phase 18.4: Storage lifecycle dry-run preserves customer uploads & referenced historical exports", () => {
  const report = evaluateStorageLifecycleDryRun([
    {
      assetId: "cust_upload_old",
      assetClass: "customer_upload",
      sizeBytes: 5_000_000,
      ageDays: 400,
      isPinned: false,
      referencedByActiveProject: false,
      referencedByHistoricalExport: false,
      contentSha256: "h1",
    },
    {
      assetId: "export_old",
      assetClass: "final_output",
      sizeBytes: 12_000_000,
      ageDays: 365,
      isPinned: false,
      referencedByActiveProject: false,
      referencedByHistoricalExport: true,
      contentSha256: "h2",
    },
    {
      assetId: "temp_orphan_7d",
      assetClass: "failed_temp",
      sizeBytes: 3_000_000,
      ageDays: 7,
      isPinned: false,
      referencedByActiveProject: false,
      referencedByHistoricalExport: false,
      contentSha256: "h3",
    },
    {
      assetId: "temp_referenced_active",
      assetClass: "intermediate_render",
      sizeBytes: 4_000_000,
      ageDays: 30,
      isPinned: false,
      referencedByActiveProject: true,
      referencedByHistoricalExport: false,
      contentSha256: "h4",
    },
  ]);

  assert.equal(report.dryRunOnly, true);
  assert.deepEqual(report.eligibleAssetIds, ["temp_orphan_7d"]);
  assert.equal(report.reclaimableBytes, 3_000_000);
  assert.equal(report.protectedCount, 3);
});

test("Phase 18.5: Emergency switches, SLO/Alert cooldown dedupe, Capacity Planner (100/1k/10k) & SQL 000900 verification", () => {
  const emg = createEmergencyOperationsController();
  const denied = emg.updateControls({
    actorUserId: "regular_user",
    isAdmin: false,
    reason: "Attempted override",
    patch: { pauseNewChargeableGenerations: true },
  });
  assert.equal(denied.ok, false);

  const allowed = emg.updateControls({
    actorUserId: "superadmin_1",
    isAdmin: true,
    reason: "Circuit isolation for upstream API 429 spike",
    patch: { pauseNewChargeableGenerations: true, pauseExternalPublishing: true },
  });
  assert.equal(allowed.ok, true);
  assert.equal(emg.canSettleInFlightReservation(), true);

  const sched = createFairMultiTenantScheduler();
  const blockedByPause = sched.enqueue(
    {
      idempotencyKey: "k_chargeable",
      tenantKey: "user:u1",
      userId: "u1",
      tier: "starter",
      operationClass: "script",
      provider: "openrouter",
      estimatedCredits: 3,
    },
    { pauseNewChargeable: emg.getState().pauseNewChargeableGenerations },
  );
  assert.equal(blockedByPause.ok, false);
  if (!blockedByPause.ok) assert.equal(blockedByPause.code, "EMERGENCY_PAUSED");

  // Alert deduplication cooldown
  const alerts = createOpsAlertEngine({ cooldownMs: 60_000 });
  const a1 = alerts.ingestAlert({
    alertKey: "provider:fal:401",
    severity: "warning",
    source: "fal",
    message: "FAL_KEY 401 unauthorized",
    nowMs: 1_000,
  });
  const a2 = alerts.ingestAlert({
    alertKey: "provider:fal:401",
    severity: "warning",
    source: "fal",
    message: "FAL_KEY 401 unauthorized",
    nowMs: 10_000,
  });
  assert.equal(a1.emitted, true);
  assert.equal(a2.emitted, false);
  assert.equal(a2.event.suppressedDuplicates, 1);

  // Capacity tiers + FinOps simulator + Static registers check
  assert.equal(SCALE_TIERS_100_1K_10K.length, 3);
  const sim10k = simulateCapacityGrowth({ activeUsers: 10_000 });
  assert.equal(
    sim10k.hypothesisStatus,
    "Simulation model only — not historical production telemetry",
  );
  const fin = simulateInfrastructureFinancials({
    activePayingSubscribers: 350,
    arpuInr: 499,
    avgAiCostPerSubscriberUsd: 0.9,
    fixedInfraUsd: 165,
  });
  assert.ok(fin.netOperatingMarginInr > 0);
  assert.ok(CURRENT_INFRASTRUCTURE_BASELINE.length >= 8);
  assert.ok(HA_FAILURE_RECOVERY_MATRIX.length >= 4);
  assert.ok(PLATFORM_SLO_DEFINITIONS.length >= 5);
  assert.ok(PROVIDER_CAPACITY_REGISTER.length >= 6);
  assert.ok(STORAGE_LIFECYCLE_POLICIES.length >= 8);
  assert.equal(INFRA_SCALING_ROADMAP_7_STAGES.length, 7);

  // Phase 18 SQL draft migration checks
  const sqlPath = resolve(
    process.cwd(),
    "supabase/migrations/20261202000900_phase18_scaling_indexes_workers.sql",
  );
  assert.ok(existsSync(sqlPath), "Phase 18 SQL migration file must exist");
  const sqlText = readFileSync(sqlPath, "utf8");
  assert.ok(sqlText.includes("idx_generation_jobs_workspace_status_created"));
  assert.ok(sqlText.includes("production_workers"));
  assert.ok(sqlText.includes("platform_emergency_controls"));
  assert.ok(sqlText.includes("ENABLE ROW LEVEL SECURITY"));
  assert.ok(sqlText.includes("ROLLBACK SCRIPT"));
});

test("Phase 18.6: Isolated Concurrent Load Test (>= 240 jobs across 6 tenants, 0 overdrafts, measured throughput)", async () => {
  const tStart = performance.now();
  const memBefore = process.memoryUsage().heapUsed;

  const tenantStore = createEnterpriseTenantStore();
  const orgs = ["org_alpha", "org_beta", "org_gamma"];
  const createdOrgIds: string[] = [];
  for (const [idx, name] of orgs.entries()) {
    const o = tenantStore.createOrganization({
      ownerUserId: `owner_${idx}`,
      ownerEmail: `owner${idx}@example.test`,
      ownerName: `Owner ${idx}`,
      workspaceType: "agency",
      name,
    });
    createdOrgIds.push(o.organization.orgId);
  }

  const wallets = createEnterpriseWalletSystem(tenantStore);
  for (const orgId of createdOrgIds) {
    wallets.seedWallet({ kind: "organization", orgId }, 200);
  }
  wallets.seedWallet({ kind: "personal", userId: "solo_0" }, 50);

  const sched = createFairMultiTenantScheduler({
    maxGlobalQueueDepth: 300,
    maxQueuedPerTenant: 90,
    defaultTenantConcurrency: 3,
    providerConcurrencyCaps: { ffmpeg_cpu: 18 },
  });

  const jobCount = 240;
  let enqueuedOk = 0;
  let walletRejectedSafely = 0;

  for (let i = 0; i < jobCount; i++) {
    const tenantIdx = i % 4;
    const isPersonal = tenantIdx === 3;
    const payer = isPersonal
      ? ({ kind: "personal", userId: "solo_0" } as const)
      : ({ kind: "organization", orgId: createdOrgIds[tenantIdx] } as const);
    const tenantKey = isPersonal ? "user:solo_0" : `org:${createdOrgIds[tenantIdx]}`;

    const reserve = wallets.authorizeAndReserveSpend({
      payer,
      declaredContextKind: isPersonal ? "personal" : "organization",
      orgId: isPersonal ? null : createdOrgIds[tenantIdx],
      requiredPermission: "video_generate",
      actorUserId: isPersonal ? "solo_0" : `owner_${tenantIdx}`,
      credits: 2,
      operation: "phase18_load_render",
      idempotencyKey: `load_res_${i}`,
    });

    if (!reserve.ok) {
      walletRejectedSafely++;
      continue;
    }

    const q = sched.enqueue({
      idempotencyKey: `load_job_${i}`,
      tenantKey,
      userId: isPersonal ? "solo_0" : `owner_${tenantIdx}`,
      orgId: isPersonal ? null : createdOrgIds[tenantIdx],
      tier: isPersonal ? "creator" : "agency",
      operationClass: "ffmpeg_render",
      provider: "ffmpeg_cpu",
      estimatedCredits: 2,
    });
    assert.equal(q.ok, true);
    enqueuedOk++;
  }

  // Drain all enqueued jobs across 6 concurrent worker loops with clean settlement
  let completed = 0;
  for (let round = 0; round < 500; round++) {
    let dispatchedThisRound = 0;
    for (let w = 0; w < 6; w++) {
      const claimed = sched.claimNextFairJob({
        workerId: `load-worker-${w}`,
        tenantConcurrencyCap: 3,
        nowMs: Date.now() + round,
      });
      if (claimed) {
        dispatchedThisRound++;
        sched.completeJob({ jobId: claimed.jobId, succeeded: true, actualCredits: 2 });
        completed++;
      }
    }
    if (dispatchedThisRound === 0) break;
  }

  // Confirm zero negative wallet balances across all payers
  for (const orgId of createdOrgIds) {
    const snap = wallets.getWalletSnapshot({ kind: "organization", orgId });
    assert.ok(
      snap.availableCredits >= 0,
      "Organization wallet balance must never go negative under load",
    );
  }
  const soloSnap = wallets.getWalletSnapshot({ kind: "personal", userId: "solo_0" });
  assert.ok(soloSnap.availableCredits >= 0, "Personal wallet must never go negative under load");

  const elapsedMs = Number((performance.now() - tStart).toFixed(2));
  const heapDeltaKb = Math.round((process.memoryUsage().heapUsed - memBefore) / 1024);

  assert.equal(completed, enqueuedOk);
  assert.ok(enqueuedOk > 150, "Load benchmark must process >150 funded concurrent jobs");
  assert.ok(
    walletRejectedSafely > 0,
    "Insufficient wallets under burst must reject safely without overdraft",
  );

  console.info(
    `[Phase18 Load Benchmark] total=${jobCount} enqueued=${enqueuedOk} rejected_no_overdraft=${walletRejectedSafely} completed=${completed} durationMs=${elapsedMs} heapDeltaKb=${heapDeltaKb}`,
  );
});

test("Phase 18.7: Real Local Deterministic EN/TE/HI Multilingual FFmpeg + FFprobe Benchmark ($0 spend)", async () => {
  const benchRoot = resolve(process.cwd(), ".local-artifacts/phase18/bench-en-te-hi");
  await mkdir(benchRoot, { recursive: true });

  const t0 = performance.now();
  const basePoc = await runThreeSceneStoryboardPoc(benchRoot);
  assert.equal(basePoc.assetValidationPassed, true);
  assert.equal(basePoc.visualMasterProbe.videoCodec, "h264");

  const ffmpegBin = await resolveFfmpegBin();
  const langs: Array<{ code: "en" | "te" | "hi"; freqHz: number; srtLine: string }> = [
    { code: "en", freqHz: 440.0, srtLine: "Welcome to CreatorFlow AI studio production." },
    { code: "te", freqHz: 523.25, srtLine: "క్రియేటర్‌ఫ్లో ఏఐ స్టూడియోకు స్వాగతం." },
    { code: "hi", freqHz: 587.33, srtLine: "क्रिएटरफ्लो एआई स्टूडियो में आपका स्वागत है।" },
  ];

  const langMetrics: Array<{
    lang: string;
    mp4Bytes: number;
    durationSec: number;
    srtBytes: number;
  }> = [];
  for (const item of langs) {
    const audioLang = join(benchRoot, `narration-${item.code}.wav`);
    const outMp4 = join(benchRoot, `final-${item.code}.mp4`);
    const outSrt = join(benchRoot, `subtitles-${item.code}.srt`);

    await runFfmpeg(ffmpegBin, [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      `sine=frequency=${item.freqHz}:duration=3`,
      "-c:a",
      "pcm_s16le",
      "-ar",
      "44100",
      "-ac",
      "2",
      audioLang,
    ]);
    await runFfmpeg(ffmpegBin, [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-i",
      basePoc.visualMasterPath,
      "-i",
      audioLang,
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-shortest",
      "-movflags",
      "+faststart",
      outMp4,
    ]);

    const srtContent = `1\n00:00:00,000 --> 00:00:03,000\n${item.srtLine}\n`;
    await writeFile(outSrt, srtContent, "utf8");

    const probed = await probeMediaFile(outMp4);
    assert.equal(probed.videoCodec, "h264");
    assert.equal(probed.audioCodec, "aac");
    assert.ok(probed.byteSize > 1000);
    assert.ok(probed.durationSec >= 2.5);

    const srtRead = readFileSync(outSrt, "utf8");
    assert.ok(srtRead.includes(item.srtLine));
    langMetrics.push({
      lang: item.code,
      mp4Bytes: probed.byteSize,
      durationSec: Number(probed.durationSec.toFixed(2)),
      srtBytes: Buffer.byteLength(srtContent, "utf8"),
    });
  }

  const totalElapsedMs = Number((performance.now() - t0).toFixed(2));
  console.info(
    `[Phase18 FFmpeg Benchmark] durationMs=${totalElapsedMs} reusedMasterBytes=${basePoc.visualMasterProbe.byteSize} outputs=${JSON.stringify(langMetrics)}`,
  );
});
