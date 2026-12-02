# FlowWriter Architecture (`src/lib/production/flow-writer-ollama.server.ts` + `src/lib/engines/flow-writer.ts`)

- **Purpose:** Multilingual script, storyboard JSON, outline, SEO, and production-plan generator supporting English, Telugu (`తెలుగు`), and Hindi (`हिन्दी`).
- **Runtime:** Loopback Ollama HTTP (`/api/chat`) + `MockFlowWriter` deterministic fallback (`INR 0`).
- **Safety & Controls:** Context-window token guard, `AbortController` timeout/cancellation, balanced JSON extraction (`extractBalancedJsonFromText`), script-tag stripping (`sanitizeGeneratedAiOutput`), and commercial license verification (`checkModelLicensePermission`).
- **Local Verification:** Adapter, security, and license guard passed; live Ollama call with `qwen2.5:3b` (`Qwen Research License` — dev evaluation only) encountered host memory ceiling (`CPU_REPACK` 1.33 GB allocation failure due to full `C:` pagefile).
