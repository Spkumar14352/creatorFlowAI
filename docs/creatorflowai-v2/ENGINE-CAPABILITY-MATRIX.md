# CreatorFlowAI V2 — Engine Capability Matrix (All 15 Native Engines + Commercial Wrappers)

| Engine ID | Name | Category | Capabilities | Languages | Pricing Known | Implementation Status | Availability | Commercial License |
|---|---|---|---|---|---|---|---|---|
| `flow-writer` | FlowWriter | `text_generation` | `text_generation`, `scriptwriting` | `en`, `te`, `hi` | Yes (`0` mock; planned unknown) | `mock_only` | `available` (mock) | Apache 2.0 (future Qwen) |
| `flow-research` | FlowResearch | `research` | `research` | `en`, `te`, `hi` | Action rate | `existing_unverified` | `requires_configuration` | Internal Proprietary |
| `flow-image` | FlowImage | `image_generation` | `image_generation`, `image_editing` | `en` | **No** | `requires_hardware` | `requires_hardware` | Apache 2.0 (FLUX.1 Schnell) |
| `flow-motion` | FlowMotion | `video_generation` | `video_generation` | `en` | **No** | `planned` | `requires_hardware` | Apache 2.0 (Wan 2.2) |
| `flow-character` | FlowCharacter | `character_consistency` | `character_consistency` | `en`, `te`, `hi` | **No** | `planned` | `requires_hardware` | Internal Proprietary |
| `flow-voice` | FlowVoice | `voiceover_generation` | `voiceover_generation` | `en`, `te`, `hi` | **No** | `planned` | `requires_hardware` | Apache 2.0 (Indic Parler) |
| `flow-audio` | FlowAudio | `audio_processing` | `audio_processing`, `music_sfx` | `en`, `te`, `hi` | Yes (local CPU compute) | **`adapter_implemented` (Artifact E Verified)** | `available` | GPL/LGPL FFmpeg binary |
| `flow-subtitle` | FlowSubtitle | `subtitle_generation` | `subtitle_generation`, `transcription` | `en`, `te`, `hi` | Yes (deterministic ops) | **`adapter_implemented` (SRT/VTT/ASS; STT planned)** | `available` | MIT |
| `flow-translate` | FlowTranslate | `translation` | `translation` | `en`, `te`, `hi` | Yes (mock) | `mock_only` | `available` (mock) | Internal Proprietary |
| `flow-editor` | FlowEditor | `video_editing` | `video_editing` | `en`, `te`, `hi` | Yes | **`adapter_implemented` (Artifact A/B Verified)** | `available` | Internal Proprietary |
| `flow-render` | FlowRender | `video_rendering` | `video_rendering` | `en`, `te`, `hi` | Yes (`render_job`) | **`adapter_implemented` (FFprobe A/B Verified)** | `available` | GPL/LGPL FFmpeg binary |
| `flow-thumbnail` | FlowThumbnail | `thumbnail_composition` | `thumbnail_composition` | `en`, `te`, `hi` | Yes | **`adapter_implemented` (Artifact C Verified)** | `available` | Internal Proprietary |
| `flow-carousel` | FlowCarousel | `carousel_composition` | `carousel_composition` | `en`, `te`, `hi` | Yes | **`adapter_implemented` (Artifact D Verified)** | `available` | Internal Proprietary |
| `flow-automation` | FlowAutomation | `workflow_automation` | `workflow_automation` | `en`, `te`, `hi` | Yes | `adapter_implemented` | `available` | Internal Proprietary |
| `flow-publish` | FlowPublish | `publishing` | `publishing` | `en`, `te`, `hi` | Yes | `existing_unverified` | `requires_configuration` | Internal Proprietary |
| `external-openrouter` | OpenRouter Text | `text_generation` | `text_generation`, `scriptwriting`, `research`, `translation` | `en`, `te`, `hi` | Yes | `adapter_implemented` | `requires_configuration` | Commercial API Terms |
| `external-fal-image` | fal.ai Image | `image_generation` | `image_generation`, `image_editing` | `en` | Yes | `adapter_implemented` | `requires_configuration` | Commercial API Terms |
| `external-fal-video` | fal.ai Video | `video_generation` | `video_generation` | `en` | Yes | `adapter_implemented` | `requires_configuration` | Commercial API Terms |
| `external-fal-voice` | fal.ai ElevenLabs | `voiceover_generation` | `voiceover_generation` | `en`, `te`, `hi` | Yes | `adapter_implemented` | `requires_configuration` | Commercial API Terms |
