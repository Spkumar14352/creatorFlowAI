# CreatorFlowAI V2 — Performance & Bundle Benchmarks (Phase 11 Update)

**Measurement Date:** 2026-12-03  
**Test Environment:** Local Windows Workstation, Node.js `v22.14.0`, Vite `v8.1.3` + Nitro, Sequential Execution (clean build & test runs).

## 1. Measured Build & Execution Timings
| Operation | Command | Measured Duration / Metric |
|---|---|---|
| **Full Production Build (Client + SSR + Nitro incl. Screens 26–33)** | `node ./node_modules/vite/bin/vite.js build` | **`6.10s`** (PASS, exit 0) |
| **Full Automated Suite (Phases 03–11, `60` tests incl. 12 FFmpeg/FFprobe media artifacts)** | `node scripts/run-phase11-tests.mjs` | **`5.78s`** (`60/60` PASS) |
| **TypeScript Whole-Repo Type Check** | `.\node_modules\.bin\tsc.cmd --noEmit` | **PASS (`exit 0`)** |
| **Public Routes Live Browser Check (`localhost:8081`)** | Headless Webview Browser (`1440×900` & `390×844`) | **`0` console errors, `0` HTTP `>=400` errors on `/`, `/features`, `/pricing`, `/help`, `/auth`, `/forgot-password`** |

## 2. Measured Largest Production SSR/Bundle Chunks (Observed in `.output/server` Build)
- `@tanstack/react-router`: `676.47 kB` (`145.88 kB` gzip)
- `jspdf`: `476.76 kB` (`124.10 kB` gzip)
- `canvg`: `330.64 kB` (`72.78 kB` gzip)
- `videos` route chunk: `318.93 kB` (`62.83 kB` gzip)
- `html2canvas`: `318.37 kB` (`63.06 kB` gzip)
- `supabase__auth-js`: `301.39 kB` (`60.08 kB` gzip)
- `jszip`: `273.76 kB` (`60.98 kB` gzip)

> **Honest Scope Note:** Live Core Web Vitals (Lighthouse LCP/INP/CLS) under real mobile network throttling were **not executed offline** and remain recommended on staging preview URLs.
