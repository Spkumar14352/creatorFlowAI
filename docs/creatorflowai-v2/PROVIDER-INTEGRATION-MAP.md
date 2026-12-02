# CreatorFlowAI V2 — External Provider Integration Map

## 1. Preserved Existing Commercial Integrations (All Server-Side Only)

| Provider | Env Key(s) | Existing File(s) | Capabilities Wrapped | Phase 03 Router Wrapper | Local `.env` State |
|---|---|---|---|---|---|
| **OpenRouter** | `OPENROUTER_API_KEY` | `src/lib/ai-provider.ts`, `src/lib/ai-gateway.server.ts` | Text generation, scripts, SEO, research, translation (`google/gemini-2.5-flash` mapped default) | `external-openrouter` (`requires_configuration`) | **Not set locally** (`INR 0` spend enforced) |
| **Lovable Gateway** | `LOVABLE_API_KEY` | `src/lib/ai-provider.ts` | Fallback gateway when hosted on Lovable Cloud | Fallback inside `ai-provider.ts` | **Not set locally** |
| **fal.ai (Images)** | `FAL_KEY` | `src/lib/fal.server.ts`, `src/routes/api/generate-image.ts` | `flux/schnell`, `flux/dev`, `nano-banana` (`image_generation`, `image_editing`, `bg_remove`, `generative_fill`) | `external-fal-image` | **Not set locally** |
| **fal.ai (Video)** | `FAL_KEY` | `src/lib/fal.server.ts`, `src/routes/api/generate-video-clip.ts`, `src/lib/model-catalog.ts` | `seedance-2.0`, `seedance-2.5` (`video_generation`, Beta) | `external-fal-video` | **Not set locally** |
| **fal.ai (ElevenLabs TTS)** | `FAL_KEY` | `src/lib/fal.server.ts`, `src/routes/api/tts.ts`, `src/lib/model-catalog.ts` | `elevenlabs/tts/turbo-v2.5`, `elevenlabs/tts/eleven-v3` (EN/TE/HI priority) | `external-fal-voice` | **Not set locally** |
| **YouTube Data API** | `YOUTUBE_API_KEY` | `src/lib/youtube-research.server.ts` | Research metrics & trending lookup (optional) | Wrapped via `flow-research` metadata | **Not set locally** |
| **Pixabay Stock Media** | `PIXABAY_API_KEY` | `src/lib/stock-media.functions.ts` | Free stock photos & video clips (`0` credits) | Preserved in Asset Library | Optional |
| **FFmpeg Local Binary** | `FFMPEG_PATH` / `PATH` / `ffmpeg-static` | `src/lib/transcode.server.ts`, `src/lib/production/flow-render.server.ts` | H.264/AAC MP4 transcoding & local composition | `flow-render` (**Verified locally**) | **Installed & Verified** |

## 2. Safeguards Preserved
- No ChatGPT Plus or Google AI personal consumer subscriptions are assumed to include API quotas.
- `ai-provider.ts`, `fal.server.ts`, and `providers/registry.server.ts` keep all API keys strictly server-side.
- `MockEngineAdapter` handles Phase 03 offline verification with `INR 0` additional API expenditure.
