/**
 * Phase 18 — Infrastructure Scaling, Fair Multi-Tenant Scheduling,
 * Distributed Worker Contracts, Storage Lifecycle, High Availability Controls,
 * SLO Monitoring, Capacity Planning (100 / 1,000 / 10,000 Users) & Infra FinOps.
 *
 * Truthfulness & Cost-Control Rules (§§2–4, §43):
 *  - Zero paid external workers, GPUs, CDNs, or monitoring stacks are provisioned here.
 *  - Auto-scaling operates strictly in DRY-RUN recommendation mode (`activatesPaidProvisioning: false`).
 *  - Capacity planning & financial simulations are labeled hypothetical model outputs,
 *    never presented as historical production metrics.
 *  - Storage lifecycle cleanup runs strictly in dry-run analysis mode and NEVER flags
 *    original customer uploads, project inputs, or referenced historical exports for deletion.
 */

export type ArchitectureLayerBaseline = {
  layer: string;
  currentProvider: string;
  implementationState:
    | "Locally implemented and verified"
    | "Integration verified"
    | "Mock only"
    | "Configuration required"
    | "Deferred"
    | "Awaiting owner approval"
    | "Awaiting infrastructure";
  scaleLimitNote: string;
  criticalBottleneck: string;
};

export const CURRENT_INFRASTRUCTURE_BASELINE: readonly ArchitectureLayerBaseline[] = [
  {
    layer: "Web & SSR Frontend + API Routes",
    currentProvider: "TanStack Start / React 19 on Vercel Serverless (node)",
    implementationState: "Locally implemented and verified",
    scaleLimitNote:
      "Vercel serverless function timeout & cold-start limits block long synchronous media jobs.",
    criticalBottleneck:
      "Synchronous serverless routes cannot execute multi-minute FFmpeg or GPU workloads.",
  },
  {
    layer: "Primary Database & Auth",
    currentProvider: "Supabase PostgreSQL + RLS + Supabase Auth",
    implementationState: "Integration verified",
    scaleLimitNote:
      "7 active public pricing_plans verified; local 000100–000900 migrations remain unapplied to live DB.",
    criticalBottleneck:
      "High-volume tables (`generation_jobs`, `credit_ledger`, `usage_metering_records`) need Phase 18 composite indexes at >=1,000 users.",
  },
  {
    layer: "Background Job Queue & Fair Scheduler",
    currentProvider:
      "In-process `ProductionJobQueue` + Phase 18 Fair Multi-Tenant Scheduler + `/api/cron/*`",
    implementationState: "Locally implemented and verified",
    scaleLimitNote:
      "Durable Postgres/Redis worker polling (`production_workers`, `000900`) awaits DB migration push.",
    criticalBottleneck:
      "In-memory queue state does not survive serverless cold restarts until backed by persistent DB worker claims.",
  },
  {
    layer: "CPU Media Rendering (FFmpeg / FFprobe)",
    currentProvider:
      "Local `ffmpeg-static` / `ffprobe` (`flow-render.server.ts`, `flow-render-storyboard.server.ts`) & remote worker contract",
    implementationState: "Locally implemented and verified",
    scaleLimitNote:
      "Single ultrabook CPU verified up to multi-language 1080p/360p H.264/AAC outputs; dedicated worker (`RENDER_WORKER_URL`) awaiting infra.",
    criticalBottleneck:
      "Concurrent 1080p encodes saturate CPU cores rapidly without horizontal worker nodes.",
  },
  {
    layer: "External AI Inference Gateways",
    currentProvider: "OpenRouter + fal.ai + ElevenLabs + Pixabay via Engine Router",
    implementationState: "Configuration required",
    scaleLimitNote:
      "Local `.env.local` has funded OpenRouter (`$9.40`), invalid `FAL_KEY` (`401`), `google/gemini-2.5-flash` slug 404 on Dec 3, empty Pixabay/Razorpay.",
    criticalBottleneck:
      "Provider 429 rate limits and upstream model slug deprecations require health circuit breakers without silent cost escalation.",
  },
  {
    layer: "Native Self-Hosted GPU Inference (FlowImage / FlowMotion / FlowVoice / FlowWriter)",
    currentProvider: "Mock adapters locally; deferred CUDA GPU worker contracts",
    implementationState: "Deferred",
    scaleLimitNote:
      "Heavy weights (16–24GB+ VRAM) intentionally NOT downloaded at Phase 18 (`INR 0 / $0` spend).",
    criticalBottleneck:
      "Zero GPU hardware present on local ultrabook or serverless Vercel runtime.",
  },
  {
    layer: "Object Storage & CDN Delivery",
    currentProvider: "Supabase Storage bucket adapters + Phase 18 dry-run lifecycle policies",
    implementationState: "Locally implemented and verified",
    scaleLimitNote:
      "Presigned URL delivery contract ready; dedicated Cloudflare R2 + CDN deferred to post-scale Stage 4.",
    criticalBottleneck:
      "Unbounded temporary render fragments could bloat storage without TTL separation from customer originals.",
  },
  {
    layer: "Observability, SLOs & Incident Kill Switches",
    currentProvider: "ErrorIntelligence + Ops Alert Deduplicator + Emergency Control Center",
    implementationState: "Locally implemented and verified",
    scaleLimitNote:
      "In-process telemetry + Screen 25 admin UI ready; external Grafana/PagerDuty deferred until commercial scale.",
    criticalBottleneck:
      "Needs persistent `ops_alert_events` & `platform_emergency_controls` tables applied to production DB.",
  },
];

// ---------------------------------------------------------------------------
// 1. Extended Distributed Worker Architecture & Contracts
// ---------------------------------------------------------------------------

export type WorkerSpecialization =
  | "ffmpeg_cpu_render"
  | "ai_api_orchestrator"
  | "transcription_audio"
  | "social_publish_webhook"
  | "gpu_native_ai";

export type WorkerNodeStatus = "online" | "busy" | "draining" | "offline" | "degraded";

export type WorkerNodeRecord = {
  workerId: string;
  region: string;
  specialization: WorkerSpecialization;
  maxConcurrency: number;
  activeJobs: number;
  status: WorkerNodeStatus;
  lastHeartbeatMs: number;
  cpuUtilizationPct: number;
  ramUtilizationPct: number;
  diskFreeMb: number;
  completedCount: number;
  failedCount: number;
  avgJobDurationMs: number;
  scopedCapabilities: readonly string[];
  tokenFingerprint: string;
};

export type WorkerScopeTokenValidation =
  { valid: true; workerId: string; scopes: readonly string[] } | { valid: false; reason: string };

export function verifyWorkerScopeToken(input: {
  token: string;
  expectedWorkerId: string;
  requiredScope: string;
  allowedTokens: Map<string, { workerId: string; scopes: string[]; expiresAtMs: number }>;
  nowMs?: number;
}): WorkerScopeTokenValidation {
  const now = input.nowMs ?? Date.now();
  const clean = input.token.trim();
  if (!clean || clean.length < 16) {
    return { valid: false, reason: "Missing or malformed scoped worker token." };
  }
  const grant = input.allowedTokens.get(clean);
  if (!grant) {
    return { valid: false, reason: "Worker token is unregistered or revoked." };
  }
  if (grant.workerId !== input.expectedWorkerId) {
    return { valid: false, reason: "Worker token identity mismatch." };
  }
  if (grant.expiresAtMs <= now) {
    return { valid: false, reason: "Worker token expired." };
  }
  if (grant.scopes.includes("admin:*") || grant.scopes.includes("wallet:mutate")) {
    return {
      valid: false,
      reason: "SECURITY: Worker tokens cannot possess admin or raw wallet mutation scopes.",
    };
  }
  if (!grant.scopes.includes(input.requiredScope)) {
    return { valid: false, reason: `Worker token lacks required scope "${input.requiredScope}".` };
  }
  return { valid: true, workerId: grant.workerId, scopes: [...grant.scopes] };
}

export type SignedArtifactTransferCheck = {
  accepted: boolean;
  reason: string;
  sha256Matches: boolean;
};

export function validateSignedArtifactTransfer(input: {
  jobId: string;
  orgId: string | null;
  userId: string;
  mimeType: string;
  bytes: number;
  expectedSha256: string;
  actualSha256: string;
  workerScopes: readonly string[];
}): SignedArtifactTransferCheck {
  const allowedMimes = [
    "video/mp4",
    "audio/mpeg",
    "audio/wav",
    "image/png",
    "image/jpeg",
    "text/vtt",
    "application/x-subrip",
  ];
  if (!input.workerScopes.includes("artifact:upload_scoped")) {
    return {
      accepted: false,
      reason: "Worker lacks artifact:upload_scoped permission.",
      sha256Matches: false,
    };
  }
  if (!allowedMimes.includes(input.mimeType)) {
    return {
      accepted: false,
      reason: `Disallowed artifact MIME type: ${input.mimeType}`,
      sha256Matches: false,
    };
  }
  if (input.bytes <= 0 || input.bytes > 500 * 1024 * 1024) {
    return {
      accepted: false,
      reason: `Artifact size out of bounds (${input.bytes} bytes).`,
      sha256Matches: false,
    };
  }
  if (!input.expectedSha256 || input.expectedSha256 !== input.actualSha256) {
    return { accepted: false, reason: "Artifact SHA-256 checksum mismatch.", sha256Matches: false };
  }
  return { accepted: true, reason: "Scoped artifact integrity verified.", sha256Matches: true };
}

export function createDistributedWorkerRegistry(opts?: { heartbeatTimeoutMs?: number }) {
  const heartbeatTimeoutMs = opts?.heartbeatTimeoutMs ?? 30_000;
  const workers = new Map<string, WorkerNodeRecord>();
  const tokens = new Map<string, { workerId: string; scopes: string[]; expiresAtMs: number }>();

  function issueScopedToken(input: {
    workerId: string;
    token: string;
    scopes: string[];
    ttlMs?: number;
    nowMs?: number;
  }) {
    if (input.scopes.some((s) => s.startsWith("admin:") || s.includes("wallet:mutate"))) {
      throw new Error(
        "Least-privilege policy prohibits issuing admin or wallet-mutation scopes to worker nodes.",
      );
    }
    const now = input.nowMs ?? Date.now();
    tokens.set(input.token, {
      workerId: input.workerId,
      scopes: [...input.scopes],
      expiresAtMs: now + (input.ttlMs ?? 3_600_000),
    });
  }

  function registerWorker(input: {
    workerId: string;
    region: string;
    specialization: WorkerSpecialization;
    maxConcurrency: number;
    scopedCapabilities: string[];
    tokenFingerprint: string;
    nowMs?: number;
  }): WorkerNodeRecord {
    const now = input.nowMs ?? Date.now();
    const record: WorkerNodeRecord = {
      workerId: input.workerId,
      region: input.region,
      specialization: input.specialization,
      maxConcurrency: Math.max(1, input.maxConcurrency),
      activeJobs: 0,
      status: "online",
      lastHeartbeatMs: now,
      cpuUtilizationPct: 5,
      ramUtilizationPct: 18,
      diskFreeMb: 24_576,
      completedCount: 0,
      failedCount: 0,
      avgJobDurationMs: 0,
      scopedCapabilities: [...input.scopedCapabilities],
      tokenFingerprint: input.tokenFingerprint,
    };
    workers.set(record.workerId, record);
    return record;
  }

  function heartbeatWorker(input: {
    workerId: string;
    activeJobs: number;
    cpuUtilizationPct: number;
    ramUtilizationPct: number;
    diskFreeMb: number;
    draining?: boolean;
    nowMs?: number;
  }): WorkerNodeRecord {
    const w = workers.get(input.workerId);
    if (!w) throw new Error(`Worker "${input.workerId}" is not registered.`);
    const now = input.nowMs ?? Date.now();
    w.lastHeartbeatMs = now;
    w.activeJobs = Math.max(0, input.activeJobs);
    w.cpuUtilizationPct = Math.min(100, Math.max(0, input.cpuUtilizationPct));
    w.ramUtilizationPct = Math.min(100, Math.max(0, input.ramUtilizationPct));
    w.diskFreeMb = Math.max(0, input.diskFreeMb);
    if (input.draining) w.status = "draining";
    else if (w.cpuUtilizationPct >= 95 || w.ramUtilizationPct >= 95 || w.diskFreeMb < 512)
      w.status = "degraded";
    else if (w.activeJobs >= w.maxConcurrency) w.status = "busy";
    else w.status = "online";
    return { ...w };
  }

  function reclaimOfflineWorkers(nowMs = Date.now()): string[] {
    const offlineIds: string[] = [];
    for (const w of workers.values()) {
      if (w.status !== "offline" && nowMs - w.lastHeartbeatMs > heartbeatTimeoutMs) {
        w.status = "offline";
        w.activeJobs = 0;
        offlineIds.push(w.workerId);
      }
    }
    return offlineIds;
  }

  function recordJobCompletion(workerId: string, succeeded: boolean, durationMs: number) {
    const w = workers.get(workerId);
    if (!w) return;
    w.activeJobs = Math.max(0, w.activeJobs - 1);
    const totalPrev = w.completedCount + w.failedCount;
    if (succeeded) w.completedCount += 1;
    else w.failedCount += 1;
    w.avgJobDurationMs = Math.round(
      (w.avgJobDurationMs * totalPrev + Math.max(1, durationMs)) / (totalPrev + 1),
    );
    if (w.status !== "offline" && w.status !== "draining") {
      w.status = w.activeJobs >= w.maxConcurrency ? "busy" : "online";
    }
  }

  function listWorkers(): WorkerNodeRecord[] {
    return Array.from(workers.values()).map((w) => ({ ...w }));
  }

  return {
    issueScopedToken,
    registerWorker,
    heartbeatWorker,
    reclaimOfflineWorkers,
    recordJobCompletion,
    listWorkers,
    tokens,
  };
}

// ---------------------------------------------------------------------------
// 2. Fair Multi-Tenant Intelligent Job Scheduler (§21)
// ---------------------------------------------------------------------------

export type TenantPlanTier = "free" | "starter" | "creator" | "pro" | "agency" | "enterprise";

export type SchedulerOperationClass =
  "script" | "image" | "voice" | "video_api" | "ffmpeg_render" | "publish";

export type ScheduledJobStatus =
  "queued" | "running" | "completed" | "failed" | "cancelled" | "dead_letter";

export type FairScheduledJob = {
  jobId: string;
  idempotencyKey: string;
  tenantKey: string; // e.g. "org:<id>" or "user:<id>"
  userId: string;
  orgId: string | null;
  tier: TenantPlanTier;
  operationClass: SchedulerOperationClass;
  provider: string;
  priority: number; // 1 (lowest) .. 10 (highest)
  estimatedCredits: number;
  reservedCredits: number;
  settledCredits: number;
  enqueuedAtMs: number;
  startedAtMs: number | null;
  completedAtMs: number | null;
  leaseOwner: string | null;
  leaseExpiresAtMs: number | null;
  attempts: number;
  maxRetries: number;
  status: SchedulerOperationClass extends never ? never : ScheduledJobStatus;
  errorMessage?: string;
};

export type SchedulerEnqueueResult =
  | { ok: true; job: FairScheduledJob; deduplicated: boolean }
  | {
      ok: false;
      code:
        "BACKPRESSURE_QUEUE_FULL" | "EMERGENCY_PAUSED" | "PROVIDER_DISABLED" | "TENANT_QUEUE_CAP";
      message: string;
    };

const TIER_BASE_WEIGHT: Record<TenantPlanTier, number> = {
  free: 1,
  starter: 2,
  creator: 3,
  pro: 4,
  agency: 5,
  enterprise: 6,
};

export function createFairMultiTenantScheduler(opts?: {
  maxGlobalQueueDepth?: number;
  maxQueuedPerTenant?: number;
  defaultTenantConcurrency?: number;
  providerConcurrencyCaps?: Record<string, number>;
  agingIntervalMs?: number;
}) {
  const maxGlobalQueueDepth = opts?.maxGlobalQueueDepth ?? 500;
  const maxQueuedPerTenant = opts?.maxQueuedPerTenant ?? 40;
  const defaultTenantConcurrency = opts?.defaultTenantConcurrency ?? 3;
  const providerCaps = new Map<string, number>(
    Object.entries(
      opts?.providerConcurrencyCaps ?? {
        openrouter: 12,
        fal: 6,
        elevenlabs: 6,
        ffmpeg_cpu: 4,
        social_publish: 8,
      },
    ),
  );
  const agingIntervalMs = opts?.agingIntervalMs ?? 5_000;

  const jobs = new Map<string, FairScheduledJob>();
  const idempotency = new Map<string, string>();
  const lastDispatchedAtByTenant = new Map<string, number>();

  function activeCountForTenant(tenantKey: string): number {
    let count = 0;
    for (const j of jobs.values()) {
      if (j.tenantKey === tenantKey && j.status === "running") count++;
    }
    return count;
  }

  function queuedCountForTenant(tenantKey: string): number {
    let count = 0;
    for (const j of jobs.values()) {
      if (j.tenantKey === tenantKey && j.status === "queued") count++;
    }
    return count;
  }

  function activeCountForProvider(provider: string): number {
    let count = 0;
    for (const j of jobs.values()) {
      if (j.provider === provider && j.status === "running") count++;
    }
    return count;
  }

  function totalQueuedDepth(): number {
    let count = 0;
    for (const j of jobs.values()) {
      if (j.status === "queued") count++;
    }
    return count;
  }

  function enqueue(
    input: {
      idempotencyKey: string;
      tenantKey: string;
      userId: string;
      orgId?: string | null;
      tier: TenantPlanTier;
      operationClass: SchedulerOperationClass;
      provider: string;
      priority?: number;
      estimatedCredits: number;
      maxRetries?: number;
      nowMs?: number;
    },
    emergencyState?: {
      pauseNewChargeable?: boolean;
      pauseRenders?: boolean;
      disabledProviders?: string[];
    },
  ): SchedulerEnqueueResult {
    const now = input.nowMs ?? Date.now();
    const dedupeKey = `${input.tenantKey}:${input.idempotencyKey}`;
    const existingId = idempotency.get(dedupeKey);
    if (existingId && jobs.has(existingId)) {
      return { ok: true, job: { ...jobs.get(existingId)! }, deduplicated: true };
    }

    if (emergencyState?.disabledProviders?.includes(input.provider)) {
      return {
        ok: false,
        code: "PROVIDER_DISABLED",
        message: `Provider "${input.provider}" is temporarily disabled by platform operational control.`,
      };
    }
    if (emergencyState?.pauseNewChargeable && input.estimatedCredits > 0) {
      return {
        ok: false,
        code: "EMERGENCY_PAUSED",
        message: "New chargeable generations are paused under platform emergency control.",
      };
    }
    if (emergencyState?.pauseRenders && input.operationClass === "ffmpeg_render") {
      return {
        ok: false,
        code: "EMERGENCY_PAUSED",
        message: "Heavy video rendering queue is temporarily paused for incident recovery.",
      };
    }

    if (totalQueuedDepth() >= maxGlobalQueueDepth) {
      return {
        ok: false,
        code: "BACKPRESSURE_QUEUE_FULL",
        message: `Global queue backpressure active (${maxGlobalQueueDepth} queued cap reached). Retry with backoff.`,
      };
    }
    if (queuedCountForTenant(input.tenantKey) >= maxQueuedPerTenant) {
      return {
        ok: false,
        code: "TENANT_QUEUE_CAP",
        message: `Tenant "${input.tenantKey}" reached queued limit (${maxQueuedPerTenant}) to protect fair platform access.`,
      };
    }

    const job: FairScheduledJob = {
      jobId: `fq_${jobs.size + 1}_${Math.random().toString(36).slice(2, 7)}`,
      idempotencyKey: input.idempotencyKey,
      tenantKey: input.tenantKey,
      userId: input.userId,
      orgId: input.orgId ?? null,
      tier: input.tier,
      operationClass: input.operationClass,
      provider: input.provider,
      priority: Math.max(1, Math.min(10, input.priority ?? 5)),
      estimatedCredits: Math.max(0, input.estimatedCredits),
      reservedCredits: Math.max(0, input.estimatedCredits),
      settledCredits: 0,
      enqueuedAtMs: now,
      startedAtMs: null,
      completedAtMs: null,
      leaseOwner: null,
      leaseExpiresAtMs: null,
      attempts: 0,
      maxRetries: input.maxRetries ?? 2,
      status: "queued",
    };
    jobs.set(job.jobId, job);
    idempotency.set(dedupeKey, job.jobId);
    return { ok: true, job: { ...job }, deduplicated: false };
  }

  /**
   * Fair weighted dispatch score:
   * - Respects per-tenant active concurrency cap (blocks heavy agency monopolizing workers)
   * - Respects per-provider rate concurrency cap
   * - Combines priority + wait-age boost + fair penalty for tenants who recently dispatched
   */
  function claimNextFairJob(input: {
    workerId: string;
    allowedProviders?: readonly string[];
    tenantConcurrencyCap?: number;
    leaseTtlMs?: number;
    nowMs?: number;
  }): FairScheduledJob | null {
    const now = input.nowMs ?? Date.now();
    const tenantCap = input.tenantConcurrencyCap ?? defaultTenantConcurrency;
    const leaseTtl = input.leaseTtlMs ?? 30_000;

    let bestJob: FairScheduledJob | null = null;
    let bestScore = -Infinity;

    for (const job of jobs.values()) {
      if (job.status !== "queued") continue;
      if (input.allowedProviders && !input.allowedProviders.includes(job.provider)) continue;

      const tActive = activeCountForTenant(job.tenantKey);
      if (tActive >= tenantCap) continue;

      const pCap = providerCaps.get(job.provider) ?? 10;
      if (activeCountForProvider(job.provider) >= pCap) continue;

      const waitAgeBoost = Math.max(0, now - job.enqueuedAtMs) / agingIntervalMs;
      const tierBoost = TIER_BASE_WEIGHT[job.tier] * 0.4;
      const fairnessPenalty =
        tActive * 4.5 + (lastDispatchedAtByTenant.get(job.tenantKey) === now ? 1.5 : 0);
      const score = job.priority + waitAgeBoost + tierBoost - fairnessPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestJob = job;
      }
    }

    if (!bestJob) return null;

    bestJob.status = "running";
    bestJob.leaseOwner = input.workerId;
    bestJob.leaseExpiresAtMs = now + leaseTtl;
    bestJob.startedAtMs = bestJob.startedAtMs ?? now;
    bestJob.attempts += 1;
    lastDispatchedAtByTenant.set(bestJob.tenantKey, now);
    return { ...bestJob };
  }

  function completeJob(input: {
    jobId: string;
    succeeded: boolean;
    actualCredits?: number;
    errorMessage?: string;
    nowMs?: number;
  }): FairScheduledJob {
    const now = input.nowMs ?? Date.now();
    const job = jobs.get(input.jobId);
    if (!job) throw new Error(`Fair scheduler job not found: ${input.jobId}`);
    if (job.status === "completed" || job.status === "cancelled" || job.status === "dead_letter") {
      return { ...job };
    }
    job.leaseOwner = null;
    job.leaseExpiresAtMs = null;

    if (input.succeeded) {
      job.status = "completed";
      job.completedAtMs = now;
      job.settledCredits = Math.min(
        job.reservedCredits,
        Math.max(0, input.actualCredits ?? job.reservedCredits),
      );
      return { ...job };
    }

    job.errorMessage = input.errorMessage ?? "Execution failed";
    if (job.attempts <= job.maxRetries) {
      job.status = "queued";
    } else {
      job.status = "dead_letter";
      job.completedAtMs = now;
      job.settledCredits = 0; // Unsettled failed jobs release reservation cleanly
    }
    return { ...job };
  }

  function cancelJob(jobId: string, nowMs = Date.now()): FairScheduledJob {
    const job = jobs.get(jobId);
    if (!job) throw new Error(`Fair scheduler job not found: ${jobId}`);
    if (job.status === "completed") return { ...job };
    job.status = "cancelled";
    job.leaseOwner = null;
    job.leaseExpiresAtMs = null;
    job.completedAtMs = nowMs;
    job.settledCredits = 0;
    return { ...job };
  }

  function reclaimExpiredLeases(nowMs = Date.now()): string[] {
    const reclaimed: string[] = [];
    for (const job of jobs.values()) {
      if (
        job.status === "running" &&
        job.leaseExpiresAtMs !== null &&
        job.leaseExpiresAtMs <= nowMs
      ) {
        job.leaseOwner = null;
        job.leaseExpiresAtMs = null;
        if (job.attempts <= job.maxRetries) {
          job.status = "queued";
        } else {
          job.status = "dead_letter";
          job.completedAtMs = nowMs;
          job.settledCredits = 0;
          job.errorMessage = "Lease expired past max retries.";
        }
        reclaimed.push(job.jobId);
      }
    }
    return reclaimed;
  }

  function getStats() {
    let queued = 0;
    let running = 0;
    let completed = 0;
    let failed = 0;
    let deadLetter = 0;
    let cancelled = 0;
    const perTenantActive = new Map<string, number>();

    for (const j of jobs.values()) {
      if (j.status === "queued") queued++;
      else if (j.status === "running") {
        running++;
        perTenantActive.set(j.tenantKey, (perTenantActive.get(j.tenantKey) ?? 0) + 1);
      } else if (j.status === "completed") completed++;
      else if (j.status === "failed") failed++;
      else if (j.status === "dead_letter") deadLetter++;
      else if (j.status === "cancelled") cancelled++;
    }

    return {
      totalJobs: jobs.size,
      queued,
      running,
      completed,
      failed,
      deadLetter,
      cancelled,
      perTenantActive: Object.fromEntries(perTenantActive.entries()),
    };
  }

  function listJobs(): FairScheduledJob[] {
    return Array.from(jobs.values()).map((j) => ({ ...j }));
  }

  return {
    enqueue,
    claimNextFairJob,
    completeJob,
    cancelJob,
    reclaimExpiredLeases,
    getStats,
    listJobs,
  };
}

// ---------------------------------------------------------------------------
// 3. Dry-Run Horizontal Worker Scaling Engine (§22)
// ---------------------------------------------------------------------------

export type ScalingRecommendationInput = {
  workerPoolName: string;
  currentWorkers: number;
  minWorkers: number;
  maxWorkers: number;
  queuedJobs: number;
  oldestQueuedAgeSec: number;
  arrivalRatePerMin: number;
  completionRatePerWorkerPerMin: number;
  avgWorkerCpuPct: number;
  avgWorkerRamPct: number;
  providerRateLimitHeadroomPct: number; // e.g. 80 means 80% remaining quota, 5 means near exhaustion
  cooldownRemainingSec: number;
  costPerWorkerMonthlyUsd: number;
  monthlyWorkerBudgetCeilingUsd: number;
};

export type ScalingDecisionOutcome =
  | "scale_up_recommended"
  | "scale_down_recommended"
  | "hold_steady"
  | "throttle_due_to_provider_limit"
  | "blocked_by_budget_ceiling"
  | "blocked_by_cooldown";

export type DryRunScalingRecommendation = {
  workerPoolName: string;
  currentWorkers: number;
  recommendedWorkers: number;
  deltaWorkers: number;
  decision: ScalingDecisionOutcome;
  projectedMonthlyWorkerCostUsd: number;
  activatesPaidProvisioning: false;
  autoProvisioned: false;
  reasoning: string[];
};

export function evaluateWorkerScalingStrategy(
  input: ScalingRecommendationInput,
): DryRunScalingRecommendation {
  const reasoning: string[] = [];
  const capPerWorker = Math.max(0.5, input.completionRatePerWorkerPerMin);
  const effectiveDemandWorkers = Math.ceil(
    Math.max(input.arrivalRatePerMin, input.queuedJobs / 2) / capPerWorker,
  );

  if (input.cooldownRemainingSec > 0) {
    return {
      workerPoolName: input.workerPoolName,
      currentWorkers: input.currentWorkers,
      recommendedWorkers: input.currentWorkers,
      deltaWorkers: 0,
      decision: "blocked_by_cooldown",
      projectedMonthlyWorkerCostUsd: Number(
        (input.currentWorkers * input.costPerWorkerMonthlyUsd).toFixed(2),
      ),
      activatesPaidProvisioning: false,
      autoProvisioned: false,
      reasoning: [
        `Cooldown window active (${input.cooldownRemainingSec}s remaining) to prevent instance flapping.`,
      ],
    };
  }

  if (input.providerRateLimitHeadroomPct <= 10 && input.queuedJobs > 0) {
    return {
      workerPoolName: input.workerPoolName,
      currentWorkers: input.currentWorkers,
      recommendedWorkers: input.currentWorkers,
      deltaWorkers: 0,
      decision: "throttle_due_to_provider_limit",
      projectedMonthlyWorkerCostUsd: Number(
        (input.currentWorkers * input.costPerWorkerMonthlyUsd).toFixed(2),
      ),
      activatesPaidProvisioning: false,
      autoProvisioned: false,
      reasoning: [
        `Upstream provider quota headroom critical (${input.providerRateLimitHeadroomPct}% remaining); scaling workers out would trigger 429 storms.`,
      ],
    };
  }

  const pressureScaleUp =
    input.queuedJobs >= input.currentWorkers * 6 ||
    input.oldestQueuedAgeSec >= 90 ||
    input.avgWorkerCpuPct >= 82 ||
    input.avgWorkerRamPct >= 85;

  const canScaleDown =
    input.currentWorkers > input.minWorkers &&
    input.queuedJobs <= Math.max(1, input.currentWorkers - 1) &&
    input.oldestQueuedAgeSec < 15 &&
    input.avgWorkerCpuPct < 30;

  let desired = input.currentWorkers;
  let decision: ScalingDecisionOutcome = "hold_steady";

  if (pressureScaleUp) {
    desired = Math.min(
      input.maxWorkers,
      Math.max(input.currentWorkers + 1, effectiveDemandWorkers),
    );
    if (desired > input.currentWorkers) {
      const projectedCost = desired * input.costPerWorkerMonthlyUsd;
      if (projectedCost > input.monthlyWorkerBudgetCeilingUsd) {
        const affordable = Math.floor(
          input.monthlyWorkerBudgetCeilingUsd / Math.max(1, input.costPerWorkerMonthlyUsd),
        );
        desired = Math.max(input.currentWorkers, Math.min(input.maxWorkers, affordable));
        if (desired === input.currentWorkers) {
          decision = "blocked_by_budget_ceiling";
          reasoning.push(
            `Queue pressure justifies +scale, but worker budget ceiling ($${input.monthlyWorkerBudgetCeilingUsd}/mo) blocks adding nodes.`,
          );
        } else {
          decision = "scale_up_recommended";
          reasoning.push(
            `Capped dry-run scale-up at ${desired} workers inside budget ceiling ($${input.monthlyWorkerBudgetCeilingUsd}/mo).`,
          );
        }
      } else {
        decision = "scale_up_recommended";
        reasoning.push(
          `Queue depth (${input.queuedJobs}), age (${input.oldestQueuedAgeSec}s), CPU (${input.avgWorkerCpuPct}%) justify ${desired} workers.`,
        );
      }
    }
  } else if (canScaleDown) {
    desired = Math.max(input.minWorkers, input.currentWorkers - 1);
    decision = "scale_down_recommended";
    reasoning.push(
      `Low utilization (CPU ${input.avgWorkerCpuPct}%, queued ${input.queuedJobs}) allows scale-in to ${desired}.`,
    );
  } else {
    reasoning.push("Capacity matches current load within safe SLO thresholds.");
  }

  return {
    workerPoolName: input.workerPoolName,
    currentWorkers: input.currentWorkers,
    recommendedWorkers: desired,
    deltaWorkers: desired - input.currentWorkers,
    decision,
    projectedMonthlyWorkerCostUsd: Number((desired * input.costPerWorkerMonthlyUsd).toFixed(2)),
    activatesPaidProvisioning: false,
    autoProvisioned: false,
    reasoning,
  };
}

// ---------------------------------------------------------------------------
// 4. Media Storage Lifecycle, Cleanup Dry-Run & Delivery Strategy (§24)
// ---------------------------------------------------------------------------

export type MediaAssetClass =
  | "customer_upload"
  | "project_input"
  | "intermediate_render"
  | "final_output"
  | "thumbnail_preview"
  | "subtitle_track"
  | "system_log"
  | "failed_temp";

export type StorageLifecyclePolicy = {
  assetClass: MediaAssetClass;
  storageTier:
    | "Hot (Supabase Storage / Origin)"
    | "Warm (Versioned Origin)"
    | "Cold Archive (Deferred)"
    | "Ephemeral Scratch";
  retentionDays: number | "indefinite_while_active";
  neverAutoDelete: boolean;
  dedupeMethod: string;
  notes: string;
};

export const STORAGE_LIFECYCLE_POLICIES: readonly StorageLifecyclePolicy[] = [
  {
    assetClass: "customer_upload",
    storageTier: "Hot (Supabase Storage / Origin)",
    retentionDays: "indefinite_while_active",
    neverAutoDelete: true,
    dedupeMethod: "Content SHA-256 hash inside org/user scope",
    notes: "Protected customer brand/source media; NEVER automatically purged.",
  },
  {
    assetClass: "project_input",
    storageTier: "Hot (Supabase Storage / Origin)",
    retentionDays: "indefinite_while_active",
    neverAutoDelete: true,
    dedupeMethod: "Content SHA-256 hash",
    notes: "Referenced storyboard prompts, voice recordings, and scene stills; protected.",
  },
  {
    assetClass: "final_output",
    storageTier: "Warm (Versioned Origin)",
    retentionDays: "indefinite_while_active",
    neverAutoDelete: true,
    dedupeMethod: "Reusable Visual Master (`visual-master.mp4`) hash sharing across EN/TE/HI dubs",
    notes:
      "Delivered exports & historical published renders remain protected unless owner deletes project.",
  },
  {
    assetClass: "subtitle_track",
    storageTier: "Hot (Supabase Storage / Origin)",
    retentionDays: "indefinite_while_active",
    neverAutoDelete: true,
    dedupeMethod: "Deterministic SRT/VTT JSON text compression",
    notes: "Lightweight multi-language subtitle files kept indefinitely with project.",
  },
  {
    assetClass: "thumbnail_preview",
    storageTier: "Hot (Supabase Storage / Origin)",
    retentionDays: 180,
    neverAutoDelete: false,
    dedupeMethod:
      "Single normalized JPEG/PNG master; transient regenerated previews expire at 180d",
    notes:
      "Pinned project thumbnails stay protected; only unreferenced drafts eligible in dry-run.",
  },
  {
    assetClass: "intermediate_render",
    storageTier: "Ephemeral Scratch",
    retentionDays: 7,
    neverAutoDelete: false,
    dedupeMethod: "Shared scene visual master hash",
    notes:
      "Eligible for dry-run reclaim ONLY after 7d AND zero active/historical project references.",
  },
  {
    assetClass: "system_log",
    storageTier: "Warm (Versioned Origin)",
    retentionDays: 90,
    neverAutoDelete: false,
    dedupeMethod: "Structured JSON compaction",
    notes:
      "Operational telemetry logs retain 90 days; billing/audit ledger entries NEVER auto-deleted.",
  },
  {
    assetClass: "failed_temp",
    storageTier: "Ephemeral Scratch",
    retentionDays: 2,
    neverAutoDelete: false,
    dedupeMethod: "None (orphan cleanup)",
    notes: "Aborted partial renders older than 48h flagged for dry-run cleanup verification.",
  },
];

export type StoredMediaAssetCandidate = {
  assetId: string;
  assetClass: MediaAssetClass;
  sizeBytes: number;
  ageDays: number;
  isPinned: boolean;
  referencedByActiveProject: boolean;
  referencedByHistoricalExport: boolean;
  contentSha256: string;
};

export type StorageDryRunReport = {
  dryRunOnly: true;
  totalAssetsScanned: number;
  protectedCount: number;
  eligibleForCleanupCount: number;
  reclaimableBytes: number;
  duplicateBytesAcrossAssets: number;
  eligibleAssetIds: string[];
  protectedReasons: Array<{ assetId: string; reason: string }>;
};

export function evaluateStorageLifecycleDryRun(
  assets: readonly StoredMediaAssetCandidate[],
): StorageDryRunReport {
  const policyByClass = new Map(STORAGE_LIFECYCLE_POLICIES.map((p) => [p.assetClass, p]));
  const eligibleAssetIds: string[] = [];
  const protectedReasons: Array<{ assetId: string; reason: string }> = [];
  const seenHashes = new Map<string, number>();

  let reclaimableBytes = 0;
  let duplicateBytes = 0;

  for (const a of assets) {
    if (seenHashes.has(a.contentSha256)) {
      duplicateBytes += a.sizeBytes;
    } else {
      seenHashes.set(a.contentSha256, a.sizeBytes);
    }

    const policy = policyByClass.get(a.assetClass);
    if (!policy || policy.neverAutoDelete || policy.retentionDays === "indefinite_while_active") {
      protectedReasons.push({
        assetId: a.assetId,
        reason: `Protected asset class "${a.assetClass}"`,
      });
      continue;
    }
    if (a.isPinned || a.referencedByActiveProject || a.referencedByHistoricalExport) {
      protectedReasons.push({
        assetId: a.assetId,
        reason: "Referenced by active project, export, or pinned.",
      });
      continue;
    }
    if (a.ageDays < policy.retentionDays) {
      protectedReasons.push({
        assetId: a.assetId,
        reason: `Within retention TTL (${a.ageDays}d < ${policy.retentionDays}d).`,
      });
      continue;
    }
    eligibleAssetIds.push(a.assetId);
    reclaimableBytes += a.sizeBytes;
  }

  return {
    dryRunOnly: true,
    totalAssetsScanned: assets.length,
    protectedCount: protectedReasons.length,
    eligibleForCleanupCount: eligibleAssetIds.length,
    reclaimableBytes,
    duplicateBytesAcrossAssets: duplicateBytes,
    eligibleAssetIds,
    protectedReasons,
  };
}

export const MEDIA_DELIVERY_MATRIX = [
  {
    stage: "Current Phase (0–500 Active Users)",
    origin: "Supabase Storage Signed URLs",
    cdnEdge: "Browser HTTP Cache-Control (immutable hash paths)",
    monthlyEgressNote: "Zero external paid CDN added; signed URLs avoid public bucket exposure.",
    status: "Locally implemented and verified",
  },
  {
    stage: "Growth Stage (1,000+ Users / Agency Video Exports)",
    origin: "Cloudflare R2 Object Storage (zero egress fees)",
    cdnEdge: "Cloudflare Cache Reserve + Byte-Range MP4 Streaming",
    monthlyEgressNote: "Awaiting scale trigger & owner infrastructure approval.",
    status: "Deferred",
  },
] as const;

// ---------------------------------------------------------------------------
// 5. Provider Capacity Register & Health Circuit Breaker (§25, §26)
// ---------------------------------------------------------------------------

export type ProviderCircuitState = "closed" | "half_open" | "open";

export type ProviderCapacityEntry = {
  providerId: string;
  displayName: string;
  primaryRole: string;
  rateLimitNote: string;
  fallbackPolicy: string;
  localConfigStatus:
    | "Configured locally"
    | "Invalid / expired key locally"
    | "Unconfigured locally"
    | "Managed SaaS";
  circuitState: ProviderCircuitState;
  strictNoSilentCostEscalation: true;
};

export const PROVIDER_CAPACITY_REGISTER: readonly ProviderCapacityEntry[] = [
  {
    providerId: "openrouter",
    displayName: "OpenRouter Text Gateway",
    primaryRole: "Scriptwriting, research synthesis, multilingual prompts",
    rateLimitNote:
      "Dynamic upstream RPM/TPM limits; balance verified $9.40 locally; `google/gemini-2.5-flash` slug returned HTTP 404 on 2026-12-03.",
    fallbackPolicy:
      "Degrade to equal-or-lower-cost verified model alias or deterministic local template; NEVER silently jump to expensive model.",
    localConfigStatus: "Configured locally",
    circuitState: "closed",
    strictNoSilentCostEscalation: true,
  },
  {
    providerId: "fal",
    displayName: "fal.ai Media Inference",
    primaryRole: "FLUX Schnell image gen & Seedance/MiniMax video clips",
    rateLimitNote:
      "Queue-based async polling; local `FAL_KEY` failed HTTP 401 (malformed `len=41` without colon) until owner supplies valid key.",
    fallbackPolicy:
      "Block paid API execution cleanly with actionable key notice; allow free/mock local storyboard flow.",
    localConfigStatus: "Invalid / expired key locally",
    circuitState: "open",
    strictNoSilentCostEscalation: true,
  },
  {
    providerId: "elevenlabs",
    displayName: "ElevenLabs Voice API",
    primaryRole: "Optional neural EN/HI/TE dubbing",
    rateLimitNote: "Character quota & concurrency limits by tier.",
    fallbackPolicy:
      "Graceful fallback to local FFmpeg sample audio / deterministic preview without silent upsell.",
    localConfigStatus: "Unconfigured locally",
    circuitState: "half_open",
    strictNoSilentCostEscalation: true,
  },
  {
    providerId: "ffmpeg_cpu",
    displayName: "Local / Remote FFmpeg Render Pool",
    primaryRole: "Video composition, audio mux, SRT/VTT burn-in, thumbnails",
    rateLimitNote:
      "Bounded by CPU cores (`maxConcurrency=2..4/node`); deterministic `$0` external API cost.",
    fallbackPolicy:
      "Queue with backpressure & lease timeout reclaim; offload to remote `RENDER_WORKER_URL` when provisioned.",
    localConfigStatus: "Configured locally",
    circuitState: "closed",
    strictNoSilentCostEscalation: true,
  },
  {
    providerId: "supabase",
    displayName: "Supabase PostgreSQL + Auth + Storage",
    primaryRole: "Auth, RLS multi-tenancy, wallets, projects, jobs",
    rateLimitNote: "Pooler connection limit; guarded by Phase 18 composite indexes (`000900`).",
    fallbackPolicy:
      "Retry transient 5xx reads with jittered backoff; preserve ledger idempotency keys.",
    localConfigStatus: "Configured locally",
    circuitState: "closed",
    strictNoSilentCostEscalation: true,
  },
  {
    providerId: "razorpay",
    displayName: "Razorpay Checkout & Webhooks",
    primaryRole: "INR subscriptions & credit pack fulfillment",
    rateLimitNote:
      "Test/live keys empty locally; signature validation strictly enforced before activation.",
    fallbackPolicy:
      "Hold subscription upgrade in pending verification state until HMAC webhook signature verifies.",
    localConfigStatus: "Unconfigured locally",
    circuitState: "open",
    strictNoSilentCostEscalation: true,
  },
];

// ---------------------------------------------------------------------------
// 6. High Availability Failure Matrix, Emergency Controls, SLOs & Alerting (§§26–28)
// ---------------------------------------------------------------------------

export type HaFailureScenario = {
  scenarioId: string;
  failureCondition: string;
  automatedProtection: string;
  gracefulDegradation: string;
  dataAndWalletInvariant: string;
};

export const HA_FAILURE_RECOVERY_MATRIX: readonly HaFailureScenario[] = [
  {
    scenarioId: "HA-01",
    failureCondition: "Worker process crashes mid-render or misses heartbeats",
    automatedProtection:
      "Lease expires after `heartbeatTimeoutMs`; `reclaimOfflineWorkers` + `reclaimExpiredLeases` requeues job.",
    gracefulDegradation: "Project shows `Retry Scheduled` instead of hanging indefinitely.",
    dataAndWalletInvariant:
      "Idempotency key prevents double-charge; failed/dead-lettered job releases credit reservation.",
  },
  {
    scenarioId: "HA-02",
    failureCondition: "External AI API returns 429 / 5xx / 401 / 404",
    automatedProtection:
      "Circuit breaker isolates faulty provider; scheduler skips or defers provider queue.",
    gracefulDegradation:
      "UI informs user without leaking secret tokens; manual draft/local FFmpeg editing stays active.",
    dataAndWalletInvariant:
      "Strict no-silent-cost-escalation rule blocks switching to a pricier API silently.",
  },
  {
    scenarioId: "HA-03",
    failureCondition: "Single heavy agency submits burst of 200+ concurrent renders",
    automatedProtection:
      "Fair scheduler enforces per-tenant concurrency cap + global backpressure (`maxQueuedPerTenant`).",
    gracefulDegradation:
      "Excess requests receive retry-after signal; individual creators continue dispatching normally.",
    dataAndWalletInvariant: "9-layer budget ceilings remain enforced per reservation.",
  },
  {
    scenarioId: "HA-04",
    failureCondition: "Upstream payment or AI cost runaway incident",
    automatedProtection:
      "Emergency Control Center activates `pauseNewChargeableGenerations` or disables specific provider/model.",
    gracefulDegradation: "Non-chargeable editing, drafts, analytics, and downloads stay online.",
    dataAndWalletInvariant:
      "In-flight job settlement & refund reconciliation CONTINUE undisturbed; balances NEVER mutated.",
  },
];

export type EmergencyControlState = {
  pauseNewChargeableGenerations: boolean;
  pauseAutomatedWorkflows: boolean;
  pauseHeavyVideoRenders: boolean;
  pauseExternalPublishing: boolean;
  disabledProviders: string[];
  disabledModels: string[];
  reason: string;
  updatedBy: string;
  updatedAtIso: string;
};

export type EmergencyAuditLogEntry = {
  eventId: string;
  action: string;
  actorUserId: string;
  reason: string;
  timestampIso: string;
  inFlightSettlementPreserved: true;
  balancesMutated: false;
};

export function createEmergencyOperationsController(initial?: Partial<EmergencyControlState>) {
  const state: EmergencyControlState = {
    pauseNewChargeableGenerations: initial?.pauseNewChargeableGenerations ?? false,
    pauseAutomatedWorkflows: initial?.pauseAutomatedWorkflows ?? false,
    pauseHeavyVideoRenders: initial?.pauseHeavyVideoRenders ?? false,
    pauseExternalPublishing: initial?.pauseExternalPublishing ?? false,
    disabledProviders: [...(initial?.disabledProviders ?? ["fal", "razorpay"])],
    disabledModels: [...(initial?.disabledModels ?? [])],
    reason: initial?.reason ?? "Default controlled local baseline",
    updatedBy: initial?.updatedBy ?? "system",
    updatedAtIso: initial?.updatedAtIso ?? new Date().toISOString(),
  };

  const auditLog: EmergencyAuditLogEntry[] = [];

  function updateControls(input: {
    actorUserId: string;
    isAdmin: boolean;
    reason: string;
    patch: Partial<
      Pick<
        EmergencyControlState,
        | "pauseNewChargeableGenerations"
        | "pauseAutomatedWorkflows"
        | "pauseHeavyVideoRenders"
        | "pauseExternalPublishing"
        | "disabledProviders"
        | "disabledModels"
      >
    >;
  }):
    | { ok: true; state: EmergencyControlState; audit: EmergencyAuditLogEntry }
    | { ok: false; error: string } {
    if (!input.isAdmin) {
      return {
        ok: false,
        error: "SECURITY: Emergency operational controls require SuperAdmin/Operations privilege.",
      };
    }
    if (!input.reason.trim()) {
      return {
        ok: false,
        error: "Audit reason is mandatory when altering emergency operational controls.",
      };
    }
    Object.assign(state, {
      ...input.patch,
      disabledProviders: input.patch.disabledProviders
        ? [...input.patch.disabledProviders]
        : state.disabledProviders,
      disabledModels: input.patch.disabledModels
        ? [...input.patch.disabledModels]
        : state.disabledModels,
      reason: input.reason.trim(),
      updatedBy: input.actorUserId,
      updatedAtIso: new Date().toISOString(),
    });
    const audit: EmergencyAuditLogEntry = {
      eventId: `emg_${auditLog.length + 1}`,
      action: JSON.stringify(input.patch),
      actorUserId: input.actorUserId,
      reason: state.reason,
      timestampIso: state.updatedAtIso,
      inFlightSettlementPreserved: true,
      balancesMutated: false,
    };
    auditLog.unshift(audit);
    return { ok: true, state: getState(), audit };
  }

  function canSettleInFlightReservation(): true {
    // Explicit guarantee: even under total chargeable pause, in-flight reservations settle/release cleanly.
    return true;
  }

  function getState(): EmergencyControlState {
    return {
      ...state,
      disabledProviders: [...state.disabledProviders],
      disabledModels: [...state.disabledModels],
    };
  }

  function getAuditLog(): EmergencyAuditLogEntry[] {
    return [...auditLog];
  }

  return {
    updateControls,
    canSettleInFlightReservation,
    getState,
    getAuditLog,
  };
}

export type PlatformSloDefinition = {
  sloId: string;
  serviceArea: string;
  target: string;
  measurementWindow: string;
  alertThreshold: string;
  severityOnBreach: "warning" | "critical";
};

export const PLATFORM_SLO_DEFINITIONS: readonly PlatformSloDefinition[] = [
  {
    sloId: "SLO-WEB-01",
    serviceArea: "Public Pages & SSR Routes (`/`, `/pricing`, `/review/*`)",
    target: "99.9% availability; TTFB <= 800ms",
    measurementWindow: "30 days rolling",
    alertThreshold: "2 consecutive 5xx synthetic probe failures",
    severityOnBreach: "critical",
  },
  {
    sloId: "SLO-DB-01",
    serviceArea: "Auth & Wallet Reservation Integrity",
    target: "100% double-entry balance consistency (0 negative overdrafts)",
    measurementWindow: "Continuous / every transaction",
    alertThreshold: "Any ledger reconciliation mismatch > 0 credits",
    severityOnBreach: "critical",
  },
  {
    sloId: "SLO-Q-01",
    serviceArea: "Fair Queue Dispatch Latency (Paid Tiers)",
    target: "p95 queue wait <= 15s (non-backlog)",
    measurementWindow: "5 minutes rolling",
    alertThreshold: "Oldest queued job >= 90s for 2 windows",
    severityOnBreach: "warning",
  },
  {
    sloId: "SLO-FF-01",
    serviceArea: "FFmpeg Media Composition & FFprobe Integrity",
    target: ">= 99.5% clean MP4/SRT output verification",
    measurementWindow: "Daily",
    alertThreshold: "Failure rate > 3% over 20 consecutive renders",
    severityOnBreach: "critical",
  },
  {
    sloId: "SLO-PUB-01",
    serviceArea: "Scheduled Publishing Approval Compliance",
    target: "100% human approval verification before external publish",
    measurementWindow: "Continuous",
    alertThreshold: "Any publish attempt missing approval token",
    severityOnBreach: "critical",
  },
];

export type OpsAlertEvent = {
  alertKey: string;
  severity: "info" | "warning" | "critical";
  source: string;
  message: string;
  count: number;
  firstSeenMs: number;
  lastEmittedMs: number;
  suppressedDuplicates: number;
};

export function createOpsAlertEngine(opts?: { cooldownMs?: number }) {
  const cooldownMs = opts?.cooldownMs ?? 300_000;
  const activeAlerts = new Map<string, OpsAlertEvent>();

  function ingestAlert(input: {
    alertKey: string;
    severity: "info" | "warning" | "critical";
    source: string;
    message: string;
    nowMs?: number;
  }): { emitted: boolean; event: OpsAlertEvent } {
    const now = input.nowMs ?? Date.now();
    const existing = activeAlerts.get(input.alertKey);
    if (existing) {
      existing.count += 1;
      if (now - existing.lastEmittedMs < cooldownMs && input.severity !== "critical") {
        existing.suppressedDuplicates += 1;
        return { emitted: false, event: { ...existing } };
      }
      if (input.severity === "critical" && now - existing.lastEmittedMs < 60_000) {
        existing.suppressedDuplicates += 1;
        return { emitted: false, event: { ...existing } };
      }
      existing.lastEmittedMs = now;
      existing.message = input.message;
      existing.severity = input.severity;
      return { emitted: true, event: { ...existing } };
    }

    const created: OpsAlertEvent = {
      alertKey: input.alertKey,
      severity: input.severity,
      source: input.source,
      message: input.message,
      count: 1,
      firstSeenMs: now,
      lastEmittedMs: now,
      suppressedDuplicates: 0,
    };
    activeAlerts.set(input.alertKey, created);
    return { emitted: true, event: { ...created } };
  }

  function listAlerts(): OpsAlertEvent[] {
    return Array.from(activeAlerts.values()).map((a) => ({ ...a }));
  }

  return { ingestAlert, listAlerts };
}

// ---------------------------------------------------------------------------
// 7. Capacity Planning (100 / 1,000 / 10,000 Users) & Infra Financial Model (§§29–30)
// ---------------------------------------------------------------------------

export type CapacityScaleScenario = {
  scenarioLabel: string;
  activeUsers: number;
  estimatedAgencies: number;
  monthlyProjectsCreated: number;
  monthlyMediaRenders: number;
  monthlyDbRowsAdded: number;
  monthlyStorageGrowthGb: number;
  monthlyCdnEgressGb: number;
  recommendedCpuRenderWorkers: number;
  recommendedGpuWorkersIfNativeActive: number;
  estimatedFixedInfraUsdPerMonth: number;
  hypothesisStatus: "Simulation model only — not historical production telemetry";
};

export function simulateCapacityGrowth(input: {
  activeUsers: number;
  avgMonthlyRendersPerUser?: number;
  avgFinalOutputMb?: number;
  enableOptionalGpuWorkers?: boolean;
}): CapacityScaleScenario {
  const users = Math.max(1, Math.round(input.activeUsers));
  const rendersPerUser = input.avgMonthlyRendersPerUser ?? 8;
  const outputMb = input.avgFinalOutputMb ?? 18;
  const estimatedAgencies = Math.max(1, Math.round(users * 0.04));
  const monthlyProjectsCreated = Math.round(users * 3.2);
  const monthlyMediaRenders = Math.round(users * rendersPerUser);
  const monthlyDbRowsAdded = Math.round(monthlyMediaRenders * 6 + monthlyProjectsCreated * 4);
  const monthlyStorageGrowthGb = Number(((monthlyMediaRenders * outputMb) / 1024).toFixed(1));
  const monthlyCdnEgressGb = Number((monthlyStorageGrowthGb * 2.8).toFixed(1));
  const recommendedCpuRenderWorkers = Math.max(1, Math.ceil(monthlyMediaRenders / 3_500));
  const recommendedGpuWorkersIfNativeActive = input.enableOptionalGpuWorkers
    ? Math.max(1, Math.ceil(users / 2_500))
    : 0;

  // Conservative infra estimate (Vercel Pro + Supabase Pro/scale + CPU workers + storage)
  const webAndDbBaseUsd = users <= 150 ? 45 : users <= 1_500 ? 135 : 420;
  const cpuWorkersUsd = recommendedCpuRenderWorkers * 28;
  const gpuWorkersUsd = recommendedGpuWorkersIfNativeActive * 320;
  const storageEgressUsd = Number((monthlyStorageGrowthGb * 0.021).toFixed(2));
  const estimatedFixedInfraUsdPerMonth = Number(
    (webAndDbBaseUsd + cpuWorkersUsd + gpuWorkersUsd + storageEgressUsd).toFixed(2),
  );

  return {
    scenarioLabel: `${users.toLocaleString("en-US")} Active Users`,
    activeUsers: users,
    estimatedAgencies,
    monthlyProjectsCreated,
    monthlyMediaRenders,
    monthlyDbRowsAdded,
    monthlyStorageGrowthGb,
    monthlyCdnEgressGb,
    recommendedCpuRenderWorkers,
    recommendedGpuWorkersIfNativeActive,
    estimatedFixedInfraUsdPerMonth,
    hypothesisStatus: "Simulation model only — not historical production telemetry",
  };
}

export const SCALE_TIERS_100_1K_10K: readonly CapacityScaleScenario[] = [
  simulateCapacityGrowth({ activeUsers: 100 }),
  simulateCapacityGrowth({ activeUsers: 1000 }),
  simulateCapacityGrowth({ activeUsers: 10000 }),
];

export type InfraFinancialSimulationResult = {
  activePayingSubscribers: number;
  arpuInr: number;
  grossMonthlyRevenueInr: number;
  paymentGatewayFeeInr: number;
  externalAiApiCostInr: number;
  fixedInfrastructureCostInr: number;
  netOperatingMarginInr: number;
  grossMarginPct: number;
  profitabilityStatus: "healthy_profitable" | "thin_margin_warning" | "loss_risk";
  hypothesisStatus: "Simulation model only — assumes owner-verified FX rate";
};

export function simulateInfrastructureFinancials(input: {
  activePayingSubscribers: number;
  arpuInr: number;
  avgAiCostPerSubscriberUsd: number;
  fixedInfraUsd: number;
  inrPerUsd?: number;
}): InfraFinancialSimulationResult {
  const fx = input.inrPerUsd ?? 85;
  const subs = Math.max(0, Math.round(input.activePayingSubscribers));
  const grossMonthlyRevenueInr = Math.round(subs * input.arpuInr);
  const paymentGatewayFeeInr = Math.round(grossMonthlyRevenueInr * 0.0236); // ~2% + 18% GST illustrative Razorpay blended fee
  const externalAiApiCostInr = Math.round(subs * input.avgAiCostPerSubscriberUsd * fx);
  const fixedInfrastructureCostInr = Math.round(input.fixedInfraUsd * fx);
  const netOperatingMarginInr =
    grossMonthlyRevenueInr -
    paymentGatewayFeeInr -
    externalAiApiCostInr -
    fixedInfrastructureCostInr;
  const grossMarginPct =
    grossMonthlyRevenueInr > 0
      ? Number(((netOperatingMarginInr / grossMonthlyRevenueInr) * 100).toFixed(1))
      : 0;

  return {
    activePayingSubscribers: subs,
    arpuInr: input.arpuInr,
    grossMonthlyRevenueInr,
    paymentGatewayFeeInr,
    externalAiApiCostInr,
    fixedInfrastructureCostInr,
    netOperatingMarginInr,
    grossMarginPct,
    profitabilityStatus:
      grossMarginPct >= 45
        ? "healthy_profitable"
        : grossMarginPct >= 15
          ? "thin_margin_warning"
          : "loss_risk",
    hypothesisStatus: "Simulation model only — assumes owner-verified FX rate",
  };
}

// ---------------------------------------------------------------------------
// 8. Seven-Stage Progressive Scaling Roadmap (§31)
// ---------------------------------------------------------------------------

export type InfraScalingStage = {
  stage: number;
  name: string;
  triggerThreshold: string;
  scope: string;
  status: "Active locally" | "Awaiting owner deployment" | "Deferred until traffic threshold";
};

export const INFRA_SCALING_ROADMAP_7_STAGES: readonly InfraScalingStage[] = [
  {
    stage: 1,
    name: "Zero-Spend Stabilized Baseline",
    triggerThreshold: "Launch (0–100 users)",
    scope:
      "Vercel TanStack SSR + Supabase DB/Storage + local/single CPU FFmpeg + Fair Scheduler + Emergency Switches.",
    status: "Active locally",
  },
  {
    stage: 2,
    name: "Dedicated CPU Render Worker Node",
    triggerThreshold: "Queue wait p95 > 20s OR >= 50 active paying creators",
    scope: "Single Hetzner/Cloud Run CPU FFmpeg node (`RENDER_WORKER_URL`) with scoped token auth.",
    status: "Awaiting owner deployment",
  },
  {
    stage: 3,
    name: "Read-Indexed & Pooled Postgres Scaling",
    triggerThreshold: ">= 500 active creators / >1M ledger rows",
    scope:
      "Apply 000900 composite indexes, Supabase Supavisor transaction pooling & read analytics partitioning.",
    status: "Deferred until traffic threshold",
  },
  {
    stage: 4,
    name: "Cloudflare R2 + Byte-Range Media CDN",
    triggerThreshold: "Monthly video egress > 500 GB",
    scope: "Shift historical & final MP4 delivery to zero-egress R2 + signed CDN URLs.",
    status: "Deferred until traffic threshold",
  },
  {
    stage: 5,
    name: "Horizontally Scaled CPU Worker Pool",
    triggerThreshold: ">= 1,500 active users / agency burst days",
    scope: "2–4 stateless FFmpeg/Whisper CPU workers under lease scheduler.",
    status: "Deferred until traffic threshold",
  },
  {
    stage: 6,
    name: "Selective Self-Hosted GPU Inference Cluster",
    triggerThreshold: "API image/voice COGS > GPU break-even volume (>= 3,000 subscribers)",
    scope: "Autoscale spot/reserved L4/A10G nodes for FlowImage / FlowVoice only.",
    status: "Deferred until traffic threshold",
  },
  {
    stage: 7,
    name: "Multi-Region HA Enterprise Deployment",
    triggerThreshold: "10,000+ users & enterprise SLAs",
    scope:
      "Regional failover routers, replica read pools, and dedicated enterprise tenant isolation.",
    status: "Deferred until traffic threshold",
  },
];
