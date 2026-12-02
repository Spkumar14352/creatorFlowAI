import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  checkModelLicensePermission,
  getManagedModelById,
  listInstallationProposals,
} from "../../src/lib/production/model-manager.ts";
import {
  buildHardwareCompatibilityMatrix,
  detectLocalHardwareSnapshot,
} from "../../src/lib/production/hardware-profiler.server.ts";
import {
  NativeWorkerPoolController,
  assertSafeLoopbackEndpoint,
  assertSafeRemoteWorkerConfig,
} from "../../src/lib/production/native-worker.server.ts";
import {
  extractBalancedJsonFromText,
  runFlowWriterOllama,
  sanitizeGeneratedAiOutput,
} from "../../src/lib/production/flow-writer-ollama.server.ts";
import {
  approveTranslationVersion,
  createDeterministicMockTranslation,
} from "../../src/lib/production/flow-translate.ts";
import {
  computeSttAccuracyMetrics,
  extractAudioTrackForStt,
  runNativeWhisperTranscription,
} from "../../src/lib/production/flow-subtitle-stt.server.ts";
import { synthesizeLocalResearchBrief } from "../../src/lib/production/flow-research.ts";
import {
  checkFlowVoiceExecutionAvailability,
  segmentLongNarrationScript,
  validateVoiceSynthesisRequest,
} from "../../src/lib/production/flow-voice.ts";
import { validateFlowImageRequest } from "../../src/lib/production/flow-image.ts";
import { buildCharacterMultiAnglePlan } from "../../src/lib/production/flow-character.ts";
import {
  evaluateFlowMotionRouting,
  validateFlowMotionRequest,
} from "../../src/lib/production/flow-motion.ts";
import { routeWithRuntimeTelemetry } from "../../src/lib/production/engine-router.ts";
import {
  compareWorkloadEconomics,
  estimateNativeComputeCost,
} from "../../src/lib/production/benchmark-cost.ts";
import { createSyntheticStemWav } from "../../src/lib/production/flow-audio.server.ts";

test("Hardware profiler collects real host specs and classifies workloads honestly", async () => {
  const snap = await detectLocalHardwareSnapshot();
  assert.ok(snap.cpuModel.length > 0);
  assert.ok(snap.logicalCores >= 1);
  assert.ok(snap.totalRamGb > 1);
  assert.equal(snap.runtimes.ffmpegAvailable, true);
  assert.equal(snap.runtimes.ffprobeAvailable, true);

  const matrix = buildHardwareCompatibilityMatrix(snap);
  const flowRender = matrix.find((r) => r.engineId === "flow-render");
  const flowMotion = matrix.find((r) => r.engineId === "flow-motion");
  assert.equal(flowRender?.suitability, "suitable_local_cpu");
  assert.equal(flowMotion?.suitability, "requires_remote_gpu");
});

test("Model Manager & License Guard: blocks qwen2.5:3b & FLUX.1-dev in commercial SaaS", () => {
  const qwen3b = getManagedModelById("ollama:qwen2.5:3b")!;
  const fluxDev = getManagedModelById("bfl:flux.1-dev-blocked")!;
  const qwen7b = getManagedModelById("ollama:qwen2.5:7b")!;

  assert.equal(checkModelLicensePermission(qwen3b, { commercialSaasMode: true }).permitted, false);
  assert.equal(
    checkModelLicensePermission(qwen3b, { commercialSaasMode: false, allowNonCommercialDevEval: true }).permitted,
    true,
  );
  assert.equal(checkModelLicensePermission(fluxDev, { commercialSaasMode: true }).permitted, false);
  assert.equal(checkModelLicensePermission(qwen7b, { commercialSaasMode: true }).permitted, true);

  const proposals = listInstallationProposals();
  assert.ok(proposals.every((p) => p.license === "apache_2_0" || p.license === "mit"));
});

test("Native Worker security: loopback guard, remote HTTPS/token guard, concurrency, timeout, cancel", async () => {
  assert.doesNotThrow(() => assertSafeLoopbackEndpoint("http://127.0.0.1:11434"));
  assert.throws(() => assertSafeLoopbackEndpoint("http://0.0.0.0:11434"));
  assert.throws(() => assertSafeRemoteWorkerConfig("http://127.0.0.1:8787", "super-long-token-value-123"));
  assert.throws(() => assertSafeRemoteWorkerConfig("https://worker.example.com", "short"));
  assert.doesNotThrow(() => assertSafeRemoteWorkerConfig("https://worker.example.com", "valid_worker_token_abcdef"));

  const pool = new NativeWorkerPoolController(1);
  let releaseFirst!: () => void;
  const firstPromise = pool.runControlledJob("job1", { timeoutMs: 5000 }, () => new Promise<string>((res) => {
    releaseFirst = () => res("done");
  }));

  await assert.rejects(
    () => pool.runControlledJob("job2", { timeoutMs: 1000 }, async () => "second"),
    /worker_busy/,
  );
  releaseFirst();
  assert.equal(await firstPromise, "done");

  await assert.rejects(
    () =>
      pool.runControlledJob(
        "job_timeout",
        { timeoutMs: 40 },
        (sig) =>
          new Promise((_, rej) => {
            sig.addEventListener("abort", () => rej(sig.reason));
          }),
      ),
    /timeout/,
  );
});

test("FlowWriter safety + FlowTranslate glossary/approval + FlowResearch provenance", async () => {
  const sanitized = sanitizeGeneratedAiOutput("Hello<script>alert(1)</script> world");
  assert.equal(sanitized, "Hello world");
  assert.deepEqual(extractBalancedJsonFromText("```json\n{\"ok\":true}\n```"), { ok: true });

  await assert.rejects(
    () =>
      runFlowWriterOllama({
        modelTag: "qwen2.5:3b",
        systemPrompt: "sys",
        userPrompt: "hi",
        language: "en",
        commercialSaasMode: true,
      }),
    /Blocked by License Guard/,
  );

  const mockTr = createDeterministicMockTranslation({
    sourceLanguage: "en",
    targetLanguage: "te",
    artifactKind: "subtitle",
    glossary: [{ sourceTerm: "ProdXStore", targetTerm: "ProdXStore" }],
    segments: [{ segmentId: "s1", text: "ProdXStore grew 42% [1]." }],
  });
  assert.equal(mockTr.requiresUserReview, true);
  assert.deepEqual(mockTr.segments[0].preservedNumbers, ["42%"]);
  assert.deepEqual(mockTr.segments[0].preservedCitations, ["[1]"]);
  const approved = approveTranslationVersion(mockTr, "user_1");
  assert.equal(approved.reviewApprovedByUserId, "user_1");

  const research = synthesizeLocalResearchBrief({
    topic: "Telugu Creator Economy",
    sources: [
      {
        id: "src1",
        title: "Regional Video Notes",
        kind: "user_note",
        retrievedAt: "2026-12-02",
        content: "Regional creators publish 3x weekly. Subtitles improve watch time significantly.",
      },
    ],
  });
  assert.equal(research.isLiveWebSearch, false);
  assert.ok(research.findings.length >= 2);
});

test("FlowSubtitle STT + FlowVoice + FlowImage + FlowCharacter + FlowMotion guards", async () => {
  const artifactsDir = resolve(".local-artifacts/phase06/unit-temp");
  await mkdir(artifactsDir, { recursive: true });
  const srcWav = join(artifactsDir, "stt-src.wav");
  const out16k = join(artifactsDir, "stt-16k.wav");
  await createSyntheticStemWav(srcWav, { frequenciesHz: [440], durationSec: 1.5 });
  await extractAudioTrackForStt(srcWav, out16k);

  const sttRes = await runNativeWhisperTranscription({ mediaPath: srcWav, tempWavPath: out16k });
  assert.equal(sttRes.ok, false);
  if (!sttRes.ok) {
    assert.equal(sttRes.code, "runtime_not_installed");
  }

  const acc = computeSttAccuracyMetrics("hello creator world", "hello creator");
  assert.equal(acc.wordErrorRate, 0.3333);

  const cloneCheck = validateVoiceSynthesisRequest({
    projectId: "p1",
    language: "te",
    speakerId: "custom",
    speakingSpeed: 1,
    segments: [{ id: "1", text: "నమస్కారం" }],
    isCustomVoiceClone: true,
    consentVerified: false,
  });
  assert.equal(cloneCheck.valid, false);
  const segs = segmentLongNarrationScript({
    script: "Sentence one here. Sentence two continues nicely. Sentence three wraps up cleanly.",
    language: "en",
    maxCharsPerSegment: 40,
  });
  assert.ok(segs.length >= 2);
  assert.equal(
    checkFlowVoiceExecutionAvailability({ hasNvidiaCuda: false, dedicatedVramGb: 0, parlerInstalled: false }).status,
    "requires_hardware",
  );

  const badImg = validateFlowImageRequest(
    {
      modelId: "bfl:flux.1-schnell",
      workflowTemplateId: "untrusted_python_graph" as never,
      operation: "text_to_image",
      prompt: "studio portrait",
      width: 1024,
      height: 1024,
      steps: 8,
    },
    { hasNvidiaCuda: true, dedicatedVramGb: 24, comfyUiReachable: true },
  );
  assert.equal(badImg.valid, false);

  const hwBlockedImg = validateFlowImageRequest(
    {
      modelId: "bfl:flux.1-schnell",
      workflowTemplateId: "flux_schnell_txt2img_v1",
      operation: "text_to_image",
      prompt: "studio portrait",
      width: 1024,
      height: 1024,
      steps: 8,
    },
    { hasNvidiaCuda: false, dedicatedVramGb: 0, comfyUiReachable: false },
  );
  assert.equal(hwBlockedImg.reasonCode, "hardware_insufficient");

  const charPlan = buildCharacterMultiAnglePlan({
    characterId: "char_1",
    characterName: "Kavya",
    version: 1,
    appearance: "South Asian tech educator, glasses",
    clothing: "emerald linen jacket",
    referenceUrls: ["ref://kavya/front.png"],
  });
  assert.equal(charPlan.shotPlans.length, 5);
  assert.ok(charPlan.similarityMetricNote.includes("omitted"));

  assert.equal(
    validateFlowMotionRequest({
      modelId: "wan-ai:wan2.2-ti2v-5b",
      operation: "image_to_video",
      sceneId: "sc1",
      prompt: "gentle camera dolly",
      durationSec: 4,
      width: 832,
      height: 480,
      fps: 24,
      steps: 20,
    }).valid,
    false, // missing referenceImagePath
  );
  const motionFallback = evaluateFlowMotionRouting(
    {
      modelId: "wan-ai:wan2.2-ti2v-5b",
      operation: "text_to_video",
      sceneId: "sc1",
      prompt: "cinematic misty hills",
      durationSec: 4,
      width: 832,
      height: 480,
      fps: 24,
      steps: 20,
    },
    { hasNvidiaCuda: false, dedicatedVramGb: 0, comfyUiReachable: false },
  );
  assert.equal(motionFallback.mode, "image_composition_fallback");
  assert.equal(motionFallback.isGenerativeVideo, false);

  // Router license audit + Cost calculator
  const { decision, audit } = routeWithRuntimeTelemetry(
    {
      capability: "text_generation",
      productionMode: "native",
      qualityStrategy: "economy",
      language: "te",
      preferredModelId: "ollama:qwen2.5:3b",
      userTier: "pro",
    },
    {
      envPresent: {},
      hasNvidiaGpu: false,
      availableVramGb: 0,
      hasFfmpeg: true,
      allowLiveExternalApis: false,
      allowMockEngines: true,
      commercialSaasMode: true,
      freeRamGb: 4,
    },
  );
  assert.equal(decision.ok, false);
  assert.equal(audit.licensePermitted, false);

  const computeCost = estimateNativeComputeCost("Ollama 15s", 15);
  assert.ok(computeCost.totalEstimatedComputeUsd > 0);
  const cmp = compareWorkloadEconomics({
    workload: "FFmpeg 720p",
    durationSec: 6,
    commercialApiReferenceUsd: 0.15,
    pricingReferenceDate: "2026-12-01",
    commercialApiNotes: "Ref rate",
  });
  assert.ok(cmp.nativeCost.totalEstimatedComputeUsd > 0);
});
