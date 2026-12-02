# FlowVoice Architecture (`src/lib/production/flow-voice.ts`)

- **Target Model:** `ai4bharat/indic-parler-tts` (Apache 2.0, Telugu/Hindi/English, requires `>=8 GB` CUDA VRAM).
- **Capabilities:** Sentence/scene segmentation (`segmentLongNarrationScript`) enabling single-sentence regeneration without re-rendering full documentaries, combined via `FlowAudio`.
- **Voice Safety:** `validateVoiceSynthesisRequest` blocks custom voice cloning without verified consent (`consentVerified === true`).
- **Local Status:** Adapter tested; native TTS blocked (`requires_hardware`: no NVIDIA CUDA GPU).
