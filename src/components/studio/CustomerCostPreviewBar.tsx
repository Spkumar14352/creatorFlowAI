/**
 * Phase 16 — Reusable Safe Customer Cost Preview Bar (§31).
 * Shows strategy, model, estimated credits, balance & asset reuse tips
 * WITHOUT exposing confidential provider expenses or margins.
 */
import { Coins, Sparkles, Recycle } from "lucide-react";
import { buildCustomerCostPreview } from "@/lib/production/model-intelligence";
import type { QualityStrategy } from "@/lib/production/contracts";

export function CustomerCostPreviewBar({
  strategy,
  selectedModelId,
  operation,
  estimatedCredits,
  availableCredits,
  reusableAssetsAvailable = 0,
}: {
  strategy: QualityStrategy;
  selectedModelId: string;
  operation: string;
  estimatedCredits: number;
  availableCredits: number;
  reusableAssetsAvailable?: number;
}) {
  const preview = buildCustomerCostPreview({
    strategy,
    selectedModelId,
    operation,
    estimatedCredits,
    availableCredits,
    reusableAssetsAvailable,
  });

  return (
    <div className="rounded-xl border border-border/70 bg-secondary/40 px-4 py-3 text-xs space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-primary" /> {preview.operation} · Strategy:{" "}
          <span className="uppercase">{preview.strategy}</span>
        </span>
        <span className={`font-mono font-semibold inline-flex items-center gap-1 ${preview.sufficientCredits ? "text-emerald-400" : "text-rose-400"}`}>
          <Coins className="w-3.5 h-3.5" /> Est: {preview.estimatedCredits} cr (Balance: {preview.availableCredits} cr)
        </span>
      </div>
      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2">
        <span>Model: {preview.selectedModelId}</span>
        {preview.reusableAssetsAvailable > 0 && (
          <span className="inline-flex items-center gap-1 text-sky-300">
            <Recycle className="w-3.5 h-3.5" /> {preview.reusableAssetsAvailable} reusable asset(s) ready
          </span>
        )}
      </div>
      <div className="text-[11px] text-muted-foreground">{preview.economicalTip}</div>
    </div>
  );
}
