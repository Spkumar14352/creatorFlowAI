# FlowSubtitle Architecture (`src/lib/production/flow-subtitle.ts` + `flow-subtitle-stt.server.ts`)

- **Deterministic Core (Active CPU):** SRT, WebVTT, ASS, plain-text parsing/export, overlap detection & repair, cue split/merge/shift, Unicode Telugu & Devanagari preservation, FFmpeg `libass` burn-in.
- **Native STT Extension:** Audio extraction (`extractAudioTrackForStt` -> 16kHz mono PCM WAV), `faster-whisper` runner (`runNativeWhisperTranscription`), WER/CER benchmark (`computeSttAccuracyMetrics`).
- **Local Status:** Deterministic SRT/VTT/ASS/burn-in production ready; `faster-whisper` returns honest `runtime_not_installed` (no fabricated word timings).
