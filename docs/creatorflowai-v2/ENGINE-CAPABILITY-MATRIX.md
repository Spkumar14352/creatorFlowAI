# CreatorFlowAI V2 — Engine Capability & Availability Matrix (Phase 06A)

| Logical Engine | Role | Phase 06A Availability Indicator | Active Provider / Runtime | EN / TE / HI | Deferred Future Native Target |
|---|---|---|---|---|---|
| `FlowWriter` | AI Inference | **Available through configured API** (`OPENROUTER_API_KEY`) | OpenRouter (`google/gemini-2.5-flash`) | EN, TE, HI | `ollama:qwen2.5:1.5b` / `7b` |
| `FlowResearch` | AI Inference + Local Notes | **Available through configured API** + Native organizer (`YOUTUBE_API_KEY` optional) | OpenRouter + `flow-research.ts` | EN, TE, HI | `ollama:qwen2.5:1.5b` |
| `FlowTranslate` | AI Inference | **Available through configured API** (`OPENROUTER_API_KEY`) | OpenRouter + glossary guard | EN, TE, HI | `ollama:qwen2.5:7b` |
| `FlowImage` | AI Inference + Local Crops | **Available through configured API** (`FAL_KEY`) | fal.ai (`flux/schnell`, `nano-banana`) + Canvas edits | EN prompts; TE/HI text overlays | `bfl:flux.1-schnell` |
| `FlowMotion` | AI Inference | **Available through configured API** (`FAL_KEY`) | fal.ai (`Seedance 2.0/2.5`) | EN visual prompts | `wan-ai:wan2.2-ti2v-5b` |
| `FlowCharacter` | AI Reference Generation | **Available through configured API** (`FAL_KEY`) | fal.ai `nano-banana/edit` reference arrays | Identity EN descriptions | Future PuLID / IP-Adapter |
| `FlowVoice` | AI TTS Inference | **Available through configured API** (`FAL_KEY`) | fal.ai ElevenLabs Turbo v2.5 & Eleven v3 | EN (`v2.5`), TE/HI (`eleven-v3`) | `ai4bharat:indic-parler-tts` |
| `FlowSubtitle` | Deterministic Editor + Optional STT | **Native processing available** (Editor); **Configuration required** (Auto-STT) | `flow-subtitle.ts` + FFmpeg burn-in (`STT_PROVIDER` unset) | EN, TE, HI Unicode verified | `faster-whisper:small` |
| `FlowEditor` | Deterministic Editing | **Native processing available** | TypeScript timeline engine (`INR 0`) | Agnostic | Deterministic |
| `FlowRender` | Deterministic Composition | **Native processing available** (Local Dev) / **Configuration required** on Vercel (`RENDER_WORKER_URL`) | FFmpeg 9.0 CPU (`flow-render.server.ts`) | EN, TE, HI muxing/subtitles | Remote CPU Render Worker |
| `FlowAudio` | Deterministic Audio | **Native processing available** | PCM WAV + FFmpeg mixing (`INR 0`) | Agnostic | Deterministic |
| `FlowThumbnail` | Deterministic Graphics | **Native processing available** | SVG/Canvas compositor (`INR 0`) | EN, TE, HI Unicode | Deterministic |
| `FlowCarousel` | Deterministic Graphics | **Native processing available** | Multi-slide PNG/PDF/ZIP (`INR 0`) | EN, TE, HI Unicode | Deterministic |
| `FlowAutomation` | DAG & Series Orchestration | **Native processing available** | `flow-automation-v2.ts` + Workflows A–J (`INR 0`) | EN, TE, HI | Deterministic |
| `FlowPublish` | Approval-Locked Distribution | **Configuration required** (`CRON_SECRET` + channel OAuth) | `social-publish.server.ts` / Mock Publish Kit | EN, TE, HI | Deterministic |
