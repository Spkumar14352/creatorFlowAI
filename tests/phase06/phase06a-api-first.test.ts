import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  MANAGED_MODEL_REGISTRY,
  DEFERRED_NATIVE_STATUS_LABEL,
} from "../../src/lib/production/model-manager.ts";
import { routeWithRuntimeTelemetry } from "../../src/lib/production/engine-router.ts";
import { evaluateApiFirstEngineAvailability } from "../../src/lib/production/api-first-strategy.ts";
import { auditExistingAiProviders } from "../../src/lib/production/api-provider-audit.server.ts";
import { estimateProductionCost } from "../../src/lib/production/cost-estimator.ts";
import { InMemoryCreditLedger } from "../../src/lib/production/credit-integrity.ts";
import { ProductionJobQueue } from "../../src/lib/production/job-queue.ts";

test("Phase 06A: All 6 heavy open-weight local models marked Deferred — Future Native Infrastructure", () => {
  assert.equal(DEFERRED_NATIVE_STATUS_LABEL, "Deferred — Future Native Infrastructure");
  const deferredIds = [
    "ollama:qwen2.5:1.5b",
    "ollama:qwen2.5:7b",
    "faster-whisper:small",
    "ai4bharat:indic-parler-tts",
    "bfl:flux.1-schnell",
    "wan-ai:wan2.2-ti2v-5b",
  ];
  for (const id of deferredIds) {
    const model = MANAGED_MODEL_REGISTRY.find((m) => m.id === id);
    assert.ok(model, `Missing model ${id}`);
    assert.equal(model.lifecycleState, "deferred_native", `Expected ${id} to be deferred_native`);
    assert.equal(model.healthStatus, "offline");
  }
});

test("Phase 06A: Router preserves Native Mode isolation and selects configured APIs in Smart Hybrid / Premium", () => {
  const apiEnv = {
    envPresent: { OPENROUTER_API_KEY: true, FAL_KEY: true },
    hasNvidiaGpu: false,
    availableVramGb: 0,
    hasFfmpeg: true,
    allowLiveExternalApis: true,
    allowMockEngines: false,
    commercialSaasMode: true,
    freeRamGb: 4,
  };

  // Native mode targeting deferred Qwen2.5-1.5B must fail transparently without silent paid API fallback
  const nativeBlocked = routeWithRuntimeTelemetry(
    {
      capability: "scriptwriting",
      productionMode: "native",
      qualityStrategy: "economy",
      language: "te",
      preferredModelId: "ollama:qwen2.5:1.5b",
      userTier: "creator",
    },
    apiEnv,
  );
  assert.equal(nativeBlocked.decision.ok, false);
  if (!nativeBlocked.decision.ok) {
    assert.ok(nativeBlocked.decision.error.message.includes("Deferred — Future Native Infrastructure"));
  }

  // Smart Hybrid without allowPaidFallback refuses paid fallback cleanly
  const noFallback = routeWithRuntimeTelemetry(
    {
      capability: "image_generation",
      productionMode: "smart_hybrid",
      qualityStrategy: "economy",
      language: "en",
      userTier: "creator",
      allowPaidFallback: false,
    },
    apiEnv,
  );
  assert.equal(noFallback.decision.ok, false);
  if (!noFallback.decision.ok) {
    assert.equal(noFallback.decision.error.code, "unauthorized_fallback");
  }

  // Smart Hybrid with allowPaidFallback selects configured fal.ai & OpenRouter cleanly
  const textApi = routeWithRuntimeTelemetry(
    {
      capability: "scriptwriting",
      productionMode: "smart_hybrid",
      qualityStrategy: "economy",
      language: "te",
      userTier: "creator",
      allowPaidFallback: true,
      maxBudgetCredits: 10,
      estimatedCreditsIfExternal: 2,
    },
    apiEnv,
  );
  assert.equal(textApi.decision.ok, true);
  if (textApi.decision.ok) {
    assert.equal(textApi.decision.selectedEngine.id, "external-openrouter");
    assert.equal(textApi.decision.isExternalPaidApi, true);
  }

  const imageApi = routeWithRuntimeTelemetry(
    {
      capability: "image_generation",
      productionMode: "smart_hybrid",
      qualityStrategy: "economy",
      language: "en",
      userTier: "creator",
      allowPaidFallback: true,
      maxBudgetCredits: 10,
      estimatedCreditsIfExternal: 2,
    },
    apiEnv,
  );
  assert.equal(imageApi.decision.ok, true);
  if (imageApi.decision.ok) {
    assert.equal(imageApi.decision.selectedEngine.id, "external-fal-image");
  }
});

test("Phase 06A: Availability indicators report API, Native, and Vercel Render Worker requirements honestly", () => {
  const localAvailability = evaluateApiFirstEngineAvailability({
    envPresent: { OPENROUTER_API_KEY: true, FAL_KEY: true, CRON_SECRET: false },
    ffmpegAvailable: true,
    isVercelRuntime: false,
  });

  const byId = new Map(localAvailability.map((e) => [e.logicalEngineId, e]));
  assert.equal(byId.get("flow-writer")?.indicator, "Available through configured API");
  assert.equal(byId.get("flow-image")?.indicator, "Available through configured API");
  assert.equal(byId.get("flow-voice")?.indicator, "Available through configured API");
  assert.equal(byId.get("flow-editor")?.indicator, "Native processing available");
  assert.equal(byId.get("flow-render")?.indicator, "Native processing available");
  assert.equal(byId.get("flow-thumbnail")?.indicator, "Native processing available");
  assert.equal(byId.get("flow-carousel")?.indicator, "Native processing available");
  assert.equal(byId.get("flow-publish")?.indicator, "Configuration required");

  // On Vercel without RENDER_WORKER_URL, FlowRender must report Configuration required
  const vercelNoWorker = evaluateApiFirstEngineAvailability({
    envPresent: { OPENROUTER_API_KEY: true, FAL_KEY: true },
    ffmpegAvailable: false,
    isVercelRuntime: true,
  });
  const vercelRender = vercelNoWorker.find((e) => e.logicalEngineId === "flow-render");
  assert.equal(vercelRender?.indicator, "Configuration required");
  assert.ok(vercelRender?.missingEnvKeys.includes("RENDER_WORKER_URL"));
});

test("Phase 06A: Provider Audit never leaks secret strings & validates cost/ledger/queue integrity", async () => {
  const prevOr = process.env.OPENROUTER_API_KEY;
  process.env.OPENROUTER_API_KEY = "sk-or-test-secret-should-never-appear-in-audit-output";
  try {
    const audit = auditExistingAiProviders();
    const serialized = JSON.stringify(audit);
    assert.equal(serialized.includes("sk-or-test-secret-should-never-appear-in-audit-output"), false);
    assert.equal(audit.envPresent.OPENROUTER_API_KEY, true);
  } finally {
    if (prevOr === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = prevOr;
  }

  // Cost estimation + atomic credit reserve + job queue idempotency + rollback
  const est = estimateProductionCost({ modelId: "unknown-external-model", productionMode: "premium_api" });
  assert.equal(est.pricingStatus, "unavailable");
  assert.equal(est.userCreditCost, null);

  const ledger = new InMemoryCreditLedger({ user_06a: 10 });
  const queue = new ProductionJobQueue(ledger, { maxConcurrentPerUser: 2 });
  const reqPayload = {
    capability: "image_generation" as const,
    prompt: "API image draft",
    language: "en",
  };
  const sub = await queue.submit({
    userId: "user_06a",
    category: "image_generation",
    provider: "fal",
    model: "fal-ai/flux/schnell",
    engineId: "external-fal-image",
    request: reqPayload,
    idempotencyKey: "k_06a_1",
    estimatedCredits: 4,
  });
  assert.equal(sub.ok, true);
  assert.equal(ledger.getBalance("user_06a"), 6);

  const dup = await queue.submit({
    userId: "user_06a",
    category: "image_generation",
    provider: "fal",
    model: "fal-ai/flux/schnell",
    engineId: "external-fal-image",
    request: reqPayload,
    idempotencyKey: "k_06a_1",
    estimatedCredits: 4,
  });
  assert.equal(dup.ok, true);
  if (dup.ok) {
    assert.equal(dup.reused, true);
  }
  assert.equal(ledger.getBalance("user_06a"), 6);

  if (sub.ok) {
    const cancelRes = await queue.cancelJob(sub.job.id, "user_06a");
    assert.equal(cancelRes.cancelled, true);
    assert.equal(ledger.getBalance("user_06a"), 10);
  }

  const envExample = fs.readFileSync(path.resolve(".env.example"), "utf8");
  assert.ok(envExample.includes("RENDER_WORKER_URL"));
  assert.ok(envExample.includes("DEFERRED"));
});
