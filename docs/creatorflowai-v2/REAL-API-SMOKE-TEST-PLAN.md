# CreatorFlowAI V2 — Controlled Real AI Smoke-Test Proposal (§11)

> **Execution Status:** **NOT EXECUTED YET (INR 0 spent in Phase 10)**. Awaiting explicit owner authorization of the capped budget below before running real external API calls.

## Proposed Minimal Representative Workloads (Tests A–G)

| Test | Provider | Model / Endpoint | Operation & Input Size | Expected Output | Est. Expense | Max Authorized Cap | App Credits Required | Validation Method |
|---|---|---|---|---|---|---|---|---|
| **Test A** | OpenRouter | `google/gemini-2.5-flash` | Generate 1 short 150-word Telugu+English video script (`<= 800` total tokens) | Structured scene JSON script | `~$0.002` | **`$0.05` (`₹4.25`)** | `1 cr` | Valid JSON schema + non-empty Telugu/English text + zero `U+FFFD` |
| **Test B** | fal.ai | `fal-ai/flux/schnell` | Generate 1 image (`square_hd`, single sample prompt) | Valid JPEG/PNG image binary | `~$0.003` | **`$0.05` (`₹4.25`)** | `1 cr` | Non-zero byte download + image magic header check |
| **Test C** | fal.ai | `MOTION_MODELS.standard` | Animate 1 still into shortest supported clip (`4s` `768P`) | Valid MP4 clip from `video-clip-status` poll | `~$0.20` | **`$0.50` (`₹42.50`)** | `motionClipCredits("standard", 4)` | `probeMediaFile` MP4 `h264`, duration `>= 3.5s` |
| **Test D** | fal.ai (ElevenLabs) | `elevenlabs/tts/eleven-v3` | Short Telugu narration (`<= 120` chars, `language_code: "te"`) | Audible MP3 voiceover stream | `~$0.02` | **`$0.10` (`₹8.50`)** | `voiceoverClipCredits()` | FFprobe `mp3`, duration `> 1s` + human native speaker review |
| **Test E** | fal.ai (ElevenLabs) | `elevenlabs/tts/turbo-v2.5` | Short Hindi + English narration (`<= 120` chars each) | Audible MP3 voiceover streams | `~$0.02` | **`$0.10` (`₹8.50`)** | `voiceoverClipCredits()` | FFprobe `mp3`, duration `> 1s` |
| **Test F** | STT Provider (`STT_PROVIDER`) | Unconfigured (`—`) | Transcribe short WAV clip | Timestamped cue array | `Unavailable` | **`$0.00` (Disabled / Skipped)** | `0 cr` | Remains blocked until `STT_PROVIDER` key & model are configured |
| **Test G** | OpenRouter | `google/gemini-2.5-flash` | Generate 1 small Publish Kit (titles, description, tags, caption) | Structured Publish Kit payload | `~$0.003` | **`$0.05` (`₹4.25`)** | `1 cr` | All fields populated, HTTP `200`, credit settlement verified |

## Combined Maximum Proposed Authorization
- **Estimated Baseline Spend:** **`~$0.25 USD` (`~₹21.25 INR` @ `₹85/$`)**
- **Strict Hard Stop Maximum Authorized Cap (with buffer, 0 auto-retries):** **`$1.00 USD` (`₹85.00 INR`)**
- **Safety Rules During Execution:** Circuit breaker set to `maxDailyUsd = $1.00`, `maxPerGen = $0.50`, auto-retries disabled (`max_retries = 0`), actual spend logged to `usage_metering_records`.
