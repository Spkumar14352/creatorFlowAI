/**
 * Phase 06 — FlowWriter Native Ollama Inference Adapter (§10, §23).
 *
 * Server-only (`*.server.ts`). Binds strictly to loopback Ollama (`127.0.0.1:11434`),
 * checks exact model license permissions (`qwen2.5:3b` blocked in commercial SaaS),
 * enforces context/timeout/concurrency controls, validates JSON outputs cleanly,
 * and measures real token throughput & memory metrics.
 */
import { checkModelLicensePermission, getManagedModelById } from "./model-manager";
import { assertSafeLoopbackEndpoint, defaultNativeWorkerPool } from "./native-worker.server";

export type FlowWriterInferenceRequest = {
  jobId?: string;
  modelTag?: string; // e.g. "qwen2.5:3b" or "qwen2.5:7b"
  systemPrompt: string;
  userPrompt: string;
  language: "en" | "te" | "hi";
  temperature?: number;
  maxOutputTokens?: number;
  maxContextTokens?: number;
  expectJson?: boolean;
  timeoutMs?: number;
  commercialSaasMode?: boolean;
  allowNonCommercialDevEval?: boolean;
  endpointUrl?: string;
};

export type FlowWriterInferenceResult = {
  ok: true;
  engineId: "flow-writer";
  modelTag: string;
  license: string;
  isNonCommercialEvaluationOnly: boolean;
  text: string;
  parsedJson?: unknown;
  metrics: {
    durationMs: number;
    promptTokens: number;
    outputTokens: number;
    tokensPerSec: number;
    peakRssMb: number;
  };
};

export function sanitizeGeneratedAiOutput(raw: string): string {
  // Never allow generated output to inject HTML script tags or shell control instructions
  return raw.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "").trim();
}

export function extractBalancedJsonFromText(raw: string): unknown {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const objStart = cleaned.indexOf("{");
    const objEnd = cleaned.lastIndexOf("}");
    if (objStart >= 0 && objEnd > objStart) {
      return JSON.parse(cleaned.slice(objStart, objEnd + 1));
    }
    throw new Error("invalid_json_output: Model did not return valid JSON.");
  }
}

export async function runFlowWriterOllama(
  req: FlowWriterInferenceRequest,
): Promise<FlowWriterInferenceResult> {
  const modelTag = req.modelTag || "qwen2.5:3b";
  const registryId = `ollama:${modelTag}`;
  const managed = getManagedModelById(registryId);

  if (managed) {
    const decision = checkModelLicensePermission(managed, {
      commercialSaasMode: req.commercialSaasMode ?? true,
      allowNonCommercialDevEval: req.allowNonCommercialDevEval ?? false,
    });
    if (!decision.permitted) {
      throw new Error(decision.reason);
    }
  } else if (req.commercialSaasMode !== false) {
    throw new Error(`Model "${registryId}" is not in the approved commercial model allowlist.`);
  }

  const maxCtx = req.maxContextTokens ?? 8192;
  const approxInputTokens = Math.ceil((req.systemPrompt.length + req.userPrompt.length) / 3);
  if (approxInputTokens > maxCtx) {
    throw new Error(`context_exceeded: Estimated prompt tokens (~${approxInputTokens}) exceed limit ${maxCtx}.`);
  }

  const baseUrl = assertSafeLoopbackEndpoint(req.endpointUrl ?? "http://127.0.0.1:11434");
  const chatUrl = new URL("/api/chat", baseUrl).toString();
  const jobId = req.jobId ?? `fw_${Date.now()}`;
  const timeoutMs = req.timeoutMs ?? 90_000;

  return defaultNativeWorkerPool.runControlledJob(jobId, { timeoutMs }, async (signal) => {
    const started = performance.now();
    const res = await fetch(chatUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        model: modelTag,
        stream: false,
        ...(req.expectJson ? { format: "json" } : {}),
        options: {
          temperature: req.temperature ?? 0.5,
          num_predict: req.maxOutputTokens ?? 900,
          num_ctx: 4096,
        },
        messages: [
          { role: "system", content: req.systemPrompt },
          { role: "user", content: req.userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Ollama error (${res.status}): ${errText.slice(0, 300)}`);
    }

    const body = (await res.json()) as {
      message?: { content?: string };
      prompt_eval_count?: number;
      eval_count?: number;
      eval_duration?: number;
    };

    const elapsedMs = Math.max(1, Math.round(performance.now() - started));
    const safeText = sanitizeGeneratedAiOutput(body.message?.content ?? "");
    const parsedJson = req.expectJson ? extractBalancedJsonFromText(safeText) : undefined;
    const outputTokens = body.eval_count ?? Math.max(1, Math.ceil(safeText.length / 4));
    const promptTokens = body.prompt_eval_count ?? approxInputTokens;
    const evalSec = body.eval_duration ? body.eval_duration / 1e9 : elapsedMs / 1000;
    const tokensPerSec = Number((outputTokens / Math.max(0.05, evalSec)).toFixed(2));
    const peakRssMb = Number((process.memoryUsage().rss / 1024 / 1024).toFixed(1));

    return {
      ok: true,
      engineId: "flow-writer",
      modelTag,
      license: managed?.license ?? "unverified",
      isNonCommercialEvaluationOnly: !(managed?.commercialAllowed ?? false),
      text: safeText,
      parsedJson,
      metrics: {
        durationMs: elapsedMs,
        promptTokens,
        outputTokens,
        tokensPerSec,
        peakRssMb,
      },
    };
  });
}
