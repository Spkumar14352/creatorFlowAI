import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Cpu, HardDrive, ShieldCheck, AlertTriangle, Server, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminNativeRuntimeStatusFn } from "@/lib/production/native-runtime.functions";

export function AdminNativeRuntimePanel() {
  const fetchStatus = useServerFn(getAdminNativeRuntimeStatusFn);
  const q = useQuery({
    queryKey: ["admin-native-runtime-status"],
    queryFn: () => fetchStatus(),
    retry: false,
  });

  if (q.isLoading) {
    return (
      <Card className="p-4 border-border/60">
        <div className="text-xs text-muted-foreground">Inspecting host hardware, models, and worker telemetry…</div>
      </Card>
    );
  }

  if (q.isError || !q.data) {
    return (
      <Card className="p-4 border-border/60">
        <div className="text-xs text-amber-500">
          Native worker telemetry unavailable: {q.error instanceof Error ? q.error.message : "check admin auth"}
        </div>
      </Card>
    );
  }

  const d = q.data;

  return (
    <Card className="p-5 space-y-4 border-border/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Server className="h-4 w-4 text-primary" /> Native AI Infrastructure, Models &amp; Worker Telemetry
          </h3>
          <p className="text-xs text-muted-foreground">
            Admin-only host inspection · Loopback bound · License-enforced model registry
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => void q.refetch()}>
          <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Refresh Probe
        </Button>
      </div>

      {/* Hardware & Runtimes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-lg border border-border/60 p-3 space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-primary" /> CPU &amp; Memory
          </div>
          <div>{d.hardware.cpuModel}</div>
          <div className="text-muted-foreground">
            {d.hardware.logicalCores} threads · {d.hardware.freeRamGb} GB free / {d.hardware.totalRamGb} GB RAM
          </div>
          <div className="text-muted-foreground">GPU: {d.hardware.gpuName}</div>
        </div>

        <div className="rounded-lg border border-border/60 p-3 space-y-1">
          <div className="font-semibold flex items-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5 text-primary" /> Storage &amp; Pool
          </div>
          {d.hardware.disks.map((disk) => (
            <div key={disk.mount} className={disk.freeGiB < 1 ? "text-destructive font-semibold" : "text-muted-foreground"}>
              {disk.mount} — {disk.freeGiB} GiB free / {disk.totalGiB} GiB
            </div>
          ))}
          <div className="text-muted-foreground">
            Worker Slots: {d.worker.activeJobs}/{d.worker.maxConcurrency} busy · Loopback Only
          </div>
        </div>

        <div className="rounded-lg border border-border/60 p-3 space-y-1">
          <div className="font-semibold">Runtimes Discovered</div>
          <div className="flex flex-wrap gap-1 pt-1">
            <Badge variant={d.runtimes.ffmpegAvailable ? "default" : "destructive"}>FFmpeg</Badge>
            <Badge variant={d.runtimes.ollamaReachable ? "default" : "secondary"}>
              Ollama ({d.runtimes.ollamaModelCount} tags)
            </Badge>
            <Badge variant={d.runtimes.comfyUiReachable ? "default" : "outline"}>ComfyUI</Badge>
            <Badge variant={d.runtimes.pythonPackages.faster_whisper ? "default" : "outline"}>
              faster-whisper
            </Badge>
          </div>
        </div>
      </div>

      {/* API-First Provider Audit & Engine Availability (No Secrets Exposed) */}
      {d.engineAvailability && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            API-First Production Engine Availability &amp; Providers
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {d.engineAvailability.map((eng) => (
              <div key={eng.logicalEngineId} className="rounded-lg border border-border/60 p-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{eng.logicalEngineName}</span>
                  <Badge
                    variant={
                      eng.indicator === "Available through configured API" || eng.indicator === "Native processing available"
                        ? "default"
                        : "secondary"
                    }
                  >
                    {eng.indicator}
                  </Badge>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {eng.apiFirstProvider ? `Provider: ${eng.apiFirstProvider}` : "Deterministic Local/Browser"}
                </div>
                <div className="text-[11px] text-muted-foreground">{eng.details}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Model License & Readiness Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border/60 text-left text-muted-foreground">
              <th className="py-2 pr-3">Model</th>
              <th className="py-2 pr-3">Engine</th>
              <th className="py-2 pr-3">License</th>
              <th className="py-2 pr-3">Size / VRAM</th>
              <th className="py-2">State</th>
            </tr>
          </thead>
          <tbody>
            {d.models.map((m) => (
              <tr key={m.id} className="border-b border-border/30">
                <td className="py-2 pr-3 font-medium">{m.officialName}</td>
                <td className="py-2 pr-3 text-muted-foreground">{m.engineId}</td>
                <td className="py-2 pr-3">
                  {m.commercialAllowed ? (
                    <Badge variant="outline" className="text-emerald-500 border-emerald-500/30">
                      <ShieldCheck className="h-3 w-3 mr-1" /> {m.license}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-amber-500 border-amber-500/30">
                      <AlertTriangle className="h-3 w-3 mr-1" /> {m.license}
                    </Badge>
                  )}
                </td>
                <td className="py-2 pr-3 text-muted-foreground">
                  {m.weightSizeGb} GB · {m.minVramGb} GB VRAM
                </td>
                <td className="py-2">
                  <Badge variant="secondary">
                    {m.lifecycleState === "deferred_native"
                      ? "Deferred — Future Native Infrastructure"
                      : m.lifecycleState}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
