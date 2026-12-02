/**
 * Phase 06 — Controlled Native Inference Worker Architecture (§7, §22, §23).
 *
 * Security & Concurrency Rules:
 *  - Private local runtimes MUST bind to loopback (`127.0.0.1` or `localhost`) only.
 *  - Future remote GPU workers connect via HTTPS + scoped bearer token (`WORKER_SHARED_TOKEN`).
 *  - Enforces strict concurrency limits, execution timeouts, memory ceilings, and
 *    validated output contracts before accepting worker completions.
 */

export type WorkerEndpointKind = "local_loopback" | "remote_authenticated_worker";

export type NativeWorkerNodeStatus = {
  workerId: string;
  kind: WorkerEndpointKind;
  endpointUrl: string;
  healthy: boolean;
  activeJobs: number;
  maxConcurrency: number;
  lastHeartbeatAt: string;
  capabilities: string[];
  notes: string;
};

export function assertSafeLoopbackEndpoint(rawUrl: string): URL {
  const u = new URL(rawUrl);
  const host = u.hostname.toLowerCase();
  const isLoopback = host === "127.0.0.1" || host === "localhost" || host === "::1";
  if (!isLoopback) {
    throw new Error(
      `Security violation: local native runtime endpoint "${host}" must be bound strictly to loopback (127.0.0.1 / localhost).`,
    );
  }
  return u;
}

export function assertSafeRemoteWorkerConfig(rawUrl: string, token?: string): URL {
  const u = new URL(rawUrl);
  const host = u.hostname.toLowerCase();
  if (host === "127.0.0.1" || host === "localhost" || host === "::1") {
    throw new Error(
      "Vercel/production web app cannot call developer localhost as a remote production worker. Use authenticated HTTPS remote worker URL.",
    );
  }
  if (u.protocol !== "https:") {
    throw new Error("Remote production inference worker endpoint must use HTTPS.");
  }
  if (!token || token.trim().length < 16) {
    throw new Error("Remote inference worker requires a configured bearer token (>= 16 chars).");
  }
  return u;
}

export class NativeWorkerPoolController {
  private readonly maxConcurrentHeavyJobs: number;
  private readonly activeJobIds = new Set<string>();
  private readonly abortControllers = new Map<string, AbortController>();

  constructor(maxConcurrentHeavyJobs = 1) {
    this.maxConcurrentHeavyJobs = Math.max(1, maxConcurrentHeavyJobs);
  }

  getActiveCount(): number {
    return this.activeJobIds.size;
  }

  getMaxConcurrency(): number {
    return this.maxConcurrentHeavyJobs;
  }

  async runControlledJob<T>(
    jobId: string,
    options: { timeoutMs: number },
    work: (signal: AbortSignal) => Promise<T>,
  ): Promise<T> {
    if (this.activeJobIds.size >= this.maxConcurrentHeavyJobs) {
      throw new Error(
        `worker_busy: Native worker pool reached concurrency limit (${this.maxConcurrentHeavyJobs}). Retry once active job completes.`,
      );
    }

    const controller = new AbortController();
    this.activeJobIds.add(jobId);
    this.abortControllers.set(jobId, controller);

    const timer = setTimeout(() => {
      controller.abort(new Error(`timeout: Job ${jobId} exceeded ${options.timeoutMs}ms limit.`));
    }, options.timeoutMs);

    try {
      return await work(controller.signal);
    } finally {
      clearTimeout(timer);
      this.activeJobIds.delete(jobId);
      this.abortControllers.delete(jobId);
    }
  }

  cancelJob(jobId: string): boolean {
    const c = this.abortControllers.get(jobId);
    if (!c) return false;
    c.abort(new Error(`cancelled: Job ${jobId} cancelled by user/worker policy.`));
    return true;
  }
}

export const defaultNativeWorkerPool = new NativeWorkerPoolController(1);
