#!/usr/bin/env node
/**
 * Local Native Inference Worker Service (§7, §22).
 *
 * Security Rules:
 *  - Binds strictly to `127.0.0.1` loopback on port `8787` (never `0.0.0.0`).
 *  - Checks local Ollama & FFmpeg health and exposes non-privileged status JSON.
 *  - Intended purely for local developer testing on Windows/Linux/macOS.
 */
import http from "node:http";
import { spawn } from "node:child_process";

const HOST = "127.0.0.1";
const PORT = Number(process.env.NATIVE_WORKER_PORT || 8787);

function checkFfmpeg() {
  return new Promise((resolve) => {
    const bin = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
    const c = spawn(bin, ["-version"], { stdio: "ignore", shell: false });
    c.on("error", () => resolve(false));
    c.on("close", (code) => resolve(code === 0));
  });
}

async function checkOllama() {
  try {
    const res = await fetch("http://127.0.0.1:11434/api/tags", { signal: AbortSignal.timeout(1200) });
    if (!res.ok) return { reachable: false, models: [] };
    const body = await res.json();
    return { reachable: true, models: (body.models || []).map((m) => m.name) };
  } catch {
    return { reachable: false, models: [] };
  }
}

const server = http.createServer(async (req, res) => {
  if (req.url === "/health" && req.method === "GET") {
    const [hasFfmpeg, ollama] = await Promise.all([checkFfmpeg(), checkOllama()]);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        ok: true,
        host: HOST,
        port: PORT,
        hasFfmpeg,
        ollamaReachable: ollama.reachable,
        ollamaModels: ollama.models,
        timestamp: new Date().toISOString(),
      }),
    );
    return;
  }
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false, error: "Not found" }));
});

server.listen(PORT, HOST, () => {
  console.log(`[CreatorFlowAI Native Worker] Listening securely on http://${HOST}:${PORT}/health`);
});
