/**
 * Durable Production Job Queue & Recovery State Machine (§12).
 *
 * Maps directly onto existing `public.generation_jobs` statuses:
 *   Draft / Queued    -> "queued"
 *   Running           -> "processing" | "rendering" | "uploading"
 *   Awaiting Approval -> "validating" (checkpoint hold flag in payload/status)
 *   Retrying          -> "queued" (with incremented retryCount & nextRetryAt)
 *   Completed         -> "completed"
 *   Failed            -> "failed"
 *   Cancelled         -> "cancelled"
 *
 * Features implemented:
 *   - Idempotent submission (duplicate requests return existing job, no double reserve)
 *   - Atomic worker claiming & lease TTL (`claimNextJob`) with concurrency cap
 *   - Timeout & stale-lease recovery (`recoverStaleJobs`)
 *   - Controlled exponential retry backoff (blocked if `uncertainCompletion === true`)
 *   - Output validation gate before marking complete & settling credits
 *   - Cancellation with automatic credit refund
 *   - Honest progress (`number | null`: null when provider doesn't report %)
 */
import type { CreditLedgerPort } from "./credit-integrity";
import type { CapabilityRequest, CommonEngineAdapter, EngineOutputPayload } from "./contracts";

export type QueueCanonicalState =
  | "draft"
  | "queued"
  | "running"
  | "awaiting_approval"
  | "retrying"
  | "completed"
  | "failed"
  | "cancelled";

export type DbGenerationJobStatus =
  | "queued"
  | "validating"
  | "processing"
  | "rendering"
  | "uploading"
  | "completed"
  | "failed"
  | "cancelled";

export function toDbJobStatus(state: QueueCanonicalState): DbGenerationJobStatus {
  switch (state) {
    case "draft":
    case "queued":
    case "retrying":
      return "queued";
    case "running":
      return "processing";
    case "awaiting_approval":
      return "validating";
    case "completed":
      return "completed";
    case "failed":
      return "failed";
    case "cancelled":
      return "cancelled";
  }
}

export type ProductionJobRecord = {
  id: string;
  userId: string;
  workspaceId: string | null;
  projectId: string | null;
  sceneId: string | null;
  category: string;
  provider: string;
  model: string;
  engineId: string;
  request: CapabilityRequest;
  output: EngineOutputPayload | null;
  state: QueueCanonicalState;
  dbStatus: DbGenerationJobStatus;
  /** `null` = indeterminate; never fabricate artificial percentages */
  progress: number | null;
  priority: number;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  nextRetryAt: number;
  retryAttempts: number;
  maxRetries: number;
  leaseOwner: string | null;
  leaseExpiresAt: number | null;
  timeoutMs: number;
  idempotencyKey: string;
  providerRequestId: string | null;
  ledgerId: string | null;
  estimatedCredits: number;
  reservedCredits: number;
  settledCredits: number;
  estimatedProviderUsd: number | null;
  actualProviderUsd: number | null;
  uncertainCompletion: boolean;
  errorCode: string | null;
  errorMessage: string | null;
};

export type SubmitQueueJobInput = {
  userId: string;
  workspaceId?: string | null;
  projectId?: string | null;
  sceneId?: string | null;
  category: string;
  provider: string;
  model: string;
  engineId: string;
  request: CapabilityRequest;
  priority?: number;
  maxRetries?: number;
  timeoutMs?: number;
  idempotencyKey: string;
  estimatedCredits: number;
  estimatedProviderUsd?: number | null;
  projectBudgetRemaining?: number;
  startAsDraft?: boolean;
};

export class ProductionJobQueue {
  private jobs = new Map<string, ProductionJobRecord>();
  private idempotencyMap = new Map<string, string>();
  private ledger: CreditLedgerPort;
  private maxConcurrentPerUser: number;

  constructor(ledger: CreditLedgerPort, opts?: { maxConcurrentPerUser?: number }) {
    this.ledger = ledger;
    this.maxConcurrentPerUser = opts?.maxConcurrentPerUser ?? 2;
  }

  async submit(
    input: SubmitQueueJobInput,
    now = Date.now(),
  ): Promise<{ ok: true; job: ProductionJobRecord; reused: boolean } | { ok: false; code: string; message: string }> {
    const dedupeKey = `${input.userId}:${input.idempotencyKey}`;
    const existingId = this.idempotencyMap.get(dedupeKey);
    if (existingId && this.jobs.has(existingId)) {
      return { ok: true, job: this.jobs.get(existingId)!, reused: true };
    }

    const jobId = `job_${crypto.randomUUID()}`;
    let ledgerId: string | null = null;
    let reserved = 0;

    if (!input.startAsDraft && input.estimatedCredits > 0) {
      const res = await this.ledger.reserve({
        userId: input.userId,
        amount: input.estimatedCredits,
        action: input.category,
        projectId: input.projectId ?? null,
        jobId,
        idempotencyKey: `job:${input.idempotencyKey}`,
        projectBudgetRemaining: input.projectBudgetRemaining,
      });
      if (!res.ok) {
        return { ok: false, code: res.code, message: res.message };
      }
      ledgerId = res.ledgerId;
      reserved = input.estimatedCredits;
    }

    const initialState: QueueCanonicalState = input.startAsDraft ? "draft" : "queued";
    const job: ProductionJobRecord = {
      id: jobId,
      userId: input.userId,
      workspaceId: input.workspaceId ?? null,
      projectId: input.projectId ?? null,
      sceneId: input.sceneId ?? null,
      category: input.category,
      provider: input.provider,
      model: input.model,
      engineId: input.engineId,
      request: input.request,
      output: null,
      state: initialState,
      dbStatus: toDbJobStatus(initialState),
      progress: null,
      priority: input.priority ?? 5,
      createdAt: now,
      startedAt: null,
      completedAt: null,
      nextRetryAt: now,
      retryAttempts: 0,
      maxRetries: input.maxRetries ?? 2,
      leaseOwner: null,
      leaseExpiresAt: null,
      timeoutMs: input.timeoutMs ?? 60_000,
      idempotencyKey: input.idempotencyKey,
      providerRequestId: null,
      ledgerId,
      estimatedCredits: input.estimatedCredits,
      reservedCredits: reserved,
      settledCredits: 0,
      estimatedProviderUsd: input.estimatedProviderUsd ?? null,
      actualProviderUsd: null,
      uncertainCompletion: false,
      errorCode: null,
      errorMessage: null,
    };

    this.jobs.set(jobId, job);
    this.idempotencyMap.set(dedupeKey, jobId);
    return { ok: true, job, reused: false };
  }

  claimNextJob(workerId: string, leaseTtlMs = 30_000, now = Date.now()): ProductionJobRecord | null {
    const runningCountByUser = new Map<string, number>();
    for (const j of this.jobs.values()) {
      if (j.state === "running") {
        runningCountByUser.set(j.userId, (runningCountByUser.get(j.userId) ?? 0) + 1);
      }
    }

    const candidates = [...this.jobs.values()]
      .filter(
        (j) =>
          (j.state === "queued" || j.state === "retrying") &&
          j.nextRetryAt <= now &&
          (runningCountByUser.get(j.userId) ?? 0) < this.maxConcurrentPerUser,
      )
      .sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt);

    const target = candidates[0];
    if (!target) return null;

    target.state = "running";
    target.dbStatus = toDbJobStatus("running");
    target.startedAt = target.startedAt ?? now;
    target.leaseOwner = workerId;
    target.leaseExpiresAt = now + leaseTtlMs;
    return target;
  }

  async executeClaimedJob(
    jobId: string,
    adapter: CommonEngineAdapter<CapabilityRequest>,
    opts?: {
      requireApprovalAfterOutput?: boolean;
      simulation?: "fail" | "uncertain";
      validateOutput?: (output: EngineOutputPayload) => { valid: boolean; reason?: string };
      now?: number;
    },
  ): Promise<ProductionJobRecord> {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);
    if (job.state === "cancelled") return job;

    const now = opts?.now ?? Date.now();
    try {
      const sub = await adapter.submitJob(job.request, {
        idempotencyKey: `${job.idempotencyKey}:attempt:${job.retryAttempts}`,
        simulation: opts?.simulation,
      });
      job.providerRequestId = sub.providerJobId;

      const statusRes = await adapter.getJobStatus(sub.jobId);
      job.progress = statusRes.progress;

      if (statusRes.status === "failed") {
        const err = statusRes.error ?? {
          code: "provider_error" as const,
          message: "Engine execution failed",
          retryable: true,
        };
        return await this.handleFailure(job, err.code, err.message, err.retryable, Boolean(err.uncertainCompletion), now);
      }

      const output = await adapter.getJobOutput(sub.jobId);
      if (opts?.validateOutput) {
        const v = opts.validateOutput(output);
        if (!v.valid) {
          return await this.handleFailure(
            job,
            "output_invalid",
            v.reason ?? "Output validation failed",
            false,
            false,
            now,
          );
        }
      }

      job.output = output;
      job.leaseOwner = null;
      job.leaseExpiresAt = null;
      job.progress = 100;

      if (opts?.requireApprovalAfterOutput) {
        job.state = "awaiting_approval";
        job.dbStatus = toDbJobStatus("awaiting_approval");
        return job;
      }

      return await this.completeAndSettle(jobId, now);
    } catch (err) {
      const norm = adapter.normalizeError(err);
      return await this.handleFailure(
        job,
        norm.code,
        norm.message,
        norm.retryable,
        Boolean(norm.uncertainCompletion),
        now,
      );
    }
  }

  async completeAndSettle(jobId: string, now = Date.now()): Promise<ProductionJobRecord> {
    const job = this.jobs.get(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);
    if (job.state === "completed") return job;

    job.state = "completed";
    job.dbStatus = toDbJobStatus("completed");
    job.completedAt = now;
    job.leaseOwner = null;
    job.leaseExpiresAt = null;
    job.progress = 100;

    if (job.ledgerId) {
      const settled = await this.ledger.settle(job.ledgerId, job.reservedCredits);
      if (settled.ok) job.settledCredits = settled.settledCredits;
    }
    return job;
  }

  private async handleFailure(
    job: ProductionJobRecord,
    code: string,
    message: string,
    retryable: boolean,
    uncertainCompletion: boolean,
    now: number,
  ): Promise<ProductionJobRecord> {
    job.leaseOwner = null;
    job.leaseExpiresAt = null;
    job.errorCode = code;
    job.errorMessage = message;
    job.uncertainCompletion = uncertainCompletion;

    // Strict financial safeguard (§12): never auto-retry expensive external jobs when provider completion is uncertain
    const canRetry = retryable && !uncertainCompletion && job.retryAttempts < job.maxRetries;
    if (canRetry) {
      job.retryAttempts += 1;
      const backoffMs = Math.min(30_000, 1000 * 2 ** (job.retryAttempts - 1));
      job.state = "retrying";
      job.dbStatus = toDbJobStatus("retrying");
      job.nextRetryAt = now + backoffMs;
      return job;
    }

    job.state = "failed";
    job.dbStatus = toDbJobStatus("failed");
    job.completedAt = now;

    // Refund only when failure is certain; uncertainCompletion holds for manual reconciliation unless released
    if (job.ledgerId && !uncertainCompletion) {
      await this.ledger.refund(job.ledgerId, code);
    }
    return job;
  }

  async cancelJob(jobId: string, userId: string): Promise<{ cancelled: boolean; reason?: string }> {
    const job = this.jobs.get(jobId);
    if (!job || job.userId !== userId) {
      return { cancelled: false, reason: "Job not found or unauthorized" };
    }
    if (job.state === "completed" || job.state === "failed" || job.state === "cancelled") {
      return { cancelled: false, reason: `Job is already ${job.state}` };
    }
    job.state = "cancelled";
    job.dbStatus = toDbJobStatus("cancelled");
    job.leaseOwner = null;
    job.leaseExpiresAt = null;
    job.errorCode = "cancelled_by_user";
    job.completedAt = Date.now();
    if (job.ledgerId) {
      await this.ledger.refund(job.ledgerId, "cancelled_by_user");
    }
    return { cancelled: true };
  }

  /**
   * Detects expired leases / timed-out running jobs and either queues a safe retry
   * or marks failed & refunds.
   */
  async recoverStaleJobs(now = Date.now()): Promise<ProductionJobRecord[]> {
    const recovered: ProductionJobRecord[] = [];
    for (const job of this.jobs.values()) {
      if (job.state !== "running") continue;
      const leaseExpired = job.leaseExpiresAt !== null && job.leaseExpiresAt < now;
      const timedOut = job.startedAt !== null && now - job.startedAt > job.timeoutMs;
      if (leaseExpired || timedOut) {
        const updated = await this.handleFailure(
          job,
          timedOut ? "timeout" : "stale_worker_lease",
          timedOut ? "Job exceeded execution timeout." : "Worker lease expired; job recovered.",
          true,
          false,
          now,
        );
        recovered.push(updated);
      }
    }
    return recovered;
  }

  getJob(jobId: string): ProductionJobRecord | undefined {
    return this.jobs.get(jobId);
  }

  listJobs(filter?: { userId?: string; projectId?: string }): ProductionJobRecord[] {
    return [...this.jobs.values()]
      .filter((j) => {
        if (filter?.userId && j.userId !== filter.userId) return false;
        if (filter?.projectId && j.projectId !== filter.projectId) return false;
        return true;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  }
}
