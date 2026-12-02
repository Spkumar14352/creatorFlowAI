/**
 * Phase 06 — Admin-Only Native Model & Worker Telemetry Server Functions (§19, §23).
 *
 * Security Rules:
 *  - Strictly gated by `requireSupabaseAuth` AND server-side `has_role(..., 'admin')`.
 *  - Ordinary customer accounts receive `Forbidden` cleanly.
 *  - Never exposes raw host filesystem paths, tokens, or env secret values.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { listInstallationProposals, MANAGED_MODEL_REGISTRY } from "./model-manager";
import { DEFAULT_LOCAL_CPU_ASSUMPTIONS, compareWorkloadEconomics } from "./benchmark-cost";

export const getAdminNativeRuntimeStatusFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleErr || !isAdmin) {
      throw new Error("Forbidden: Admin access required for system model management.");
    }

    const { detectLocalHardwareSnapshot, buildHardwareCompatibilityMatrix } = await import(
      "./hardware-profiler.server"
    );
    const { defaultNativeWorkerPool } = await import("./native-worker.server");
    const { auditExistingAiProviders } = await import("./api-provider-audit.server");
    const { evaluateApiFirstEngineAvailability } = await import("./api-first-strategy");

    const snap = await detectLocalHardwareSnapshot();
    const matrix = buildHardwareCompatibilityMatrix(snap);
    const providerAudit = auditExistingAiProviders();
    const engineAvailability = evaluateApiFirstEngineAvailability({
      envPresent: providerAudit.envPresent,
      ffmpegAvailable: snap.runtimes.ffmpegAvailable,
      isVercelRuntime: Boolean(process.env.VERCEL),
    });

    const installedTags = new Set(snap.runtimes.ollamaModels.map((m) => `ollama:${m.name}`));
    const models = MANAGED_MODEL_REGISTRY.map((m) => ({
      id: m.id,
      officialName: m.officialName,
      publisher: m.publisher,
      engineId: m.engineId,
      category: m.category,
      license: m.license,
      commercialAllowed: m.commercialAllowed,
      weightSizeGb: m.weightSizeGb,
      minRamGb: m.minRamGb,
      minVramGb: m.minVramGb,
      quantization: m.quantization,
      lifecycleState:
        m.id === "creatorflow:ffmpeg-9-cpu"
          ? snap.runtimes.ffmpegAvailable
            ? "ready"
            : "unavailable"
          : installedTags.has(m.id)
            ? m.commercialAllowed
              ? "ready"
              : "license_restricted"
            : m.lifecycleState,
      healthStatus:
        installedTags.has(m.id) && m.commercialAllowed
          ? "healthy"
          : installedTags.has(m.id) && !m.commercialAllowed
            ? "license_blocked"
            : m.healthStatus,
      supportedLanguages: m.supportedLanguages,
    }));

    return {
      collectedAt: snap.collectedAt,
      hardware: {
        os: snap.os,
        arch: snap.arch,
        cpuModel: snap.cpuModel,
        logicalCores: snap.logicalCores,
        totalRamGb: snap.totalRamGb,
        freeRamGb: snap.freeRamGb,
        gpuName: snap.gpuName,
        hasNvidiaCuda: snap.hasNvidiaCuda,
        dedicatedVramGb: snap.dedicatedVramGb,
        directMlCapable: snap.directMlCapable,
        disks: snap.disks,
      },
      runtimes: {
        nodeVersion: snap.runtimes.nodeVersion,
        pythonVersion: snap.runtimes.pythonVersion,
        ffmpegAvailable: snap.runtimes.ffmpegAvailable,
        ffprobeAvailable: snap.runtimes.ffprobeAvailable,
        ollamaInstalled: snap.runtimes.ollamaInstalled,
        ollamaReachable: snap.runtimes.ollamaReachable,
        ollamaModelCount: snap.runtimes.ollamaModels.length,
        llamaCppInstalled: snap.runtimes.llamaCppInstalled,
        comfyUiReachable: snap.runtimes.comfyUiReachable,
        pythonPackages: snap.runtimes.pythonPackages,
      },
      worker: {
        activeJobs: defaultNativeWorkerPool.getActiveCount(),
        maxConcurrency: defaultNativeWorkerPool.getMaxConcurrency(),
        loopbackBindingOnly: true,
      },
      models,
      compatibilityMatrix: matrix,
      installationProposals: listInstallationProposals(),
      providerAudit,
      engineAvailability,
      costComparisons: [
        compareWorkloadEconomics({
          workload: "FFmpeg 720p Render (6s composition)",
          durationSec: 6,
          assumptions: DEFAULT_LOCAL_CPU_ASSUMPTIONS,
          commercialApiReferenceUsd: 0.15,
          pricingReferenceDate: "2026-12-01",
          commercialApiNotes: "Illustrative managed cloud render job unit reference",
        }),
        compareWorkloadEconomics({
          workload: "Ollama Local Script Generation (15s CPU)",
          durationSec: 15,
          assumptions: DEFAULT_LOCAL_CPU_ASSUMPTIONS,
          commercialApiReferenceUsd: 0.002,
          pricingReferenceDate: "2026-12-01",
          commercialApiNotes: "Commercial Gemini 2.5 Flash equivalent ~2k tokens",
        }),
      ],
    };
  });
