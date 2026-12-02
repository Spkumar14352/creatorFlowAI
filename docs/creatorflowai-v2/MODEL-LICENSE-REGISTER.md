# CreatorFlowAI V2 — Model & Engine License Register

| Model / Engine | Source / Family | Commercial License Status | Cost & Attribution Notes | Usage Rule in CreatorFlowAI V2 |
|---|---|---|---|---|
| `flowwriter-mock` / `FlowAutomation` / `FlowEditor` | Internal | `internal_proprietary` | `INR 0` external API cost (dev mock) | Permitted for offline dev & regression tests |
| `Qwen2.5` (7B / 14B / 32B Instruct) | Alibaba Qwen | `apache_2_0` (check exact weight variant before download; small `3B` variants historically had Qwen Research terms) | Self-hosted GPU compute cost applies | Only Apache 2.0 variants permitted for production self-hosting |
| `FLUX.1 Schnell` | Black Forest Labs | `apache_2_0` | Self-hosted GPU compute cost applies | Permitted (note `FLUX.1 Dev` weights are non-commercial; use commercial API or Apache 2.0 weights only!) |
| `Wan 2.2` | Alibaba Wan | `apache_2_0` | High VRAM (24GB+) GPU cost | Permitted when deployed on verified GPU worker |
| `Indic Parler-TTS` | AI4Bharat / HuggingFace | `apache_2_0` | GPU inference cost + EN/TE/HI voice quality check required | Permitted for Telugu/Hindi/English native TTS evaluation |
| `faster-whisper` / `Whisper` | OpenAI / SYSTRAN | `mit` | CPU/GPU inference cost | Permitted for STT/captions |
| `FFmpeg` / `FFprobe` (`9.0-full_build` / `ffmpeg-static`) | FFmpeg Project | `gpl_lgpl_binary` (full build uses GPL `--enable-libx264`) | Invoked as external CLI subprocess via `spawn` (no static linking into MIT/proprietary binaries) | Preserve subprocess boundary + publish required notices if distributing binary |
| `OpenRouter` / `Gemini 2.5 Flash` / `Claude Sonnet 4` | Commercial APIs | `commercial_api_terms` | Metered per token/action USD | Server-side `OPENROUTER_API_KEY` only; never claim ChatGPT Plus / Gemini Advanced personal plans cover API calls |
| `fal.ai` (`Seedance 2.0/2.5`, `FLUX`, `Nano Banana`, `ElevenLabs v3`) | Commercial APIs | `commercial_api_terms` | Metered USD × `MARKUP (2.0)` / `CREDIT_FLOOR_USD ($0.0108)` | Server-side `FAL_KEY` only; gated by `credits-guard.server.ts` |
