# CreatorFlowAI V2 — Performance & Bundle Benchmarks (§25)

**Measurement Date:** 2026-12-02  
**Test Environment:** Local Windows Workstation, Node.js `v22.14.0`, Vite `v8.1.3` + Nitro, Sequential Execution (clean build & test runs).

## 1. Measured Build & Execution Timings
| Operation | Command | Measured Duration / Metric |
|---|---|---|
| **Full Production Build (Client + SSR + Nitro)** | `node ./node_modules/vite/bin/vite.js build` | **`5.04s`** (PASS, exit 0) |
| **Full Automated Suite (Phases 03–10, 55 tests incl. FFmpeg/FFprobe)** | `node scripts/run-phase10-tests.mjs` | **`5.11s`** (`55/55` PASS) |
| **Artifact 01–03 MP4 & 08–09 PNG/JPEG FFmpeg/FFprobe Suite** | Inside `phase10-launch-readiness.test.ts` | **`2.68s`** total for all 12 artifacts (`2s` 1080p vertical & landscape encodes + audio WAV + PDF + ZIP) |
| **TypeScript Whole-Repo Type Check** | `.\node_modules\.bin\tsc.cmd --noEmit` | **PASS (`exit 0`)** |

## 2. Measured Largest Production SSR/Bundle Chunks (Observed in `.output/server` & Client Build)
| Chunk | Raw Size | Gzipped Size | Optimization Note |
|---|---|---|---|
| `@tanstack/react-router` | `676.47 kB` | `145.88 kB` | Framework core router |
| `jspdf` | `476.76 kB` | `124.10 kB` | Used only by `/invoices` and `/carousels` PDF export |
| `canvg` | `330.64 kB` | `72.78 kB` | Lazy graphics SVG/PDF dependency |
| `videos` Studio Route | `318.93 kB` | `62.83 kB` | Split per route; dynamically split components help first-paint speed |
| `html2canvas` | `318.37 kB` | `63.06 kB` | Graphics / studio canvas capture |
| `jszip` | `273.76 kB` | `60.98 kB` | Bundle ZIP export (loaded in routes using ZIP export) |

> **Honest Scope Note:** Real browser Core Web Vitals (LCP/INP/CLS) under throttled 4G mobile networks and live multi-user Supabase query latencies were **not measured offline** and remain recommended during Phase 11 / staging verification.
