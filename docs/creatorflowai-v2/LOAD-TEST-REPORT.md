# CreatorFlowAI V2 — Controlled Load & Media Benchmark Report (Phase 18)

**Test Suite:** [`phase18-platform-scale.test.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/tests/phase18/phase18-platform-scale.test.ts) (`node scripts/run-phase18-tests.mjs`)  
**External API Spend Incurred:** **`INR 0 / $0`** (isolated deterministic local execution only)

## 1. Concurrent Multi-Tenant Scheduler & Wallet Load Benchmark (`Phase 18.6`)
- **Workload Setup:** `240` concurrent job requests submitted across `4` payers (`3` organizations @ `200` credits each + `1` solo creator @ `50` credits; `2` credits/job) dispatched across `6` concurrent simulated worker loops (`tenantConcurrencyCap = 3`).
- **Observed Results:**
  - Total submitted: **`240`**
  - Funded & enqueued cleanly: **`205`** (`100%` of funded capacity)
  - Safely rejected on insufficient wallet headroom: **`35`** (`0` negative balances, `0` overdrafts)
  - Completed & settled cleanly: **`205`**
  - Cross-tenant leaks: **`0`**
  - Measured execution time: **`47.62ms`** (heap delta: **`-525 KB`**)

## 2. Deterministic Multilingual EN / TE / HI FFmpeg + FFprobe Benchmark (`Phase 18.7`)
- **Output Directory (`.gitignore`-excluded):** `.local-artifacts/phase18/bench-en-te-hi/`
- **Shared Reusable Visual Master (`visual-master.mp4`):** `6,229` bytes (`H.264` stream reused across all 3 dubs via `-c:v copy` without re-rendering scenes).
- **Verified Outputs (via `ffprobe`):**
  - `final-en.mp4` + `subtitles-en.srt`: `54,257` bytes (`3.0s`, `h264`/`aac`), SRT `77` bytes
  - `final-te.mp4` + `subtitles-te.srt`: `54,092` bytes (`3.0s`, `h264`/`aac`), SRT `136` bytes (`Telugu Unicode` intact)
  - `final-hi.mp4` + `subtitles-hi.srt`: `54,175` bytes (`3.0s`, `h264`/`aac`), SRT `153` bytes (`Hindi Unicode` intact)
- **Measured Total FFmpeg + FFprobe Pipeline Time:** **`3,942.69ms`** (`0` failures)
