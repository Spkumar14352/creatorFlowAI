# CreatorFlowAI V2 — Cost & Risk Register (Phase 06 Update)

**Actual Spend Across Phases 01–06:** **`INR 0 / $0`**

| ID | Category | Severity | Phase 06 Status | Description & Mitigation |
|---|---|---|---|---|
| R-08 | Host Storage / Memory | **Critical Local Blocker** | **Observed Live** | `C:` has `0–0.25 GiB` free and free RAM `~2.3 GB`, causing Ollama `CPU_REPACK` OOM on `qwen2.5:3b` and preventing Python package installs. Free `>=10–15 GB` on `C:` before local LLM/STT installs. |
| R-09 | Licensing | **Mitigated in Code** | **Enforced** | `qwen2.5:3b` (`Qwen Research License`) and `FLUX.1-dev` (`Non-Commercial`) blocked automatically in Commercial SaaS mode via `checkModelLicensePermission` & `routeWithRuntimeTelemetry`. |
| R-10 | Hardware / GPU | **Open (Expected)** | **Enforced** | Local host has Intel Iris Xe iGPU only (0 NVIDIA CUDA VRAM). `FlowVoice`, `FlowImage`, `FlowCharacter`, `FlowMotion` require remote L4/A100 GPU workers (`requires_hardware`). |
| R-11 | Supabase Env | **Mitigated in Code; Key Needed** | **`b166bfc`** | `SUPABASE_SERVICE_ROLE_KEY` still missing locally in `.env.local` (`.env` only holds public keys). Add to `.env.local` before running live billing/Generate Kit against DB. |
