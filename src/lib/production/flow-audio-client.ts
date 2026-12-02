/**
 * FlowAudio — Client-Safe Audio Production Model, Voice Catalog & Web Audio Mixer.
 *
 * Truthfulness & Licensing rules:
 *  - Separates commercial TTS providers (ElevenLabs / browser SpeechSynthesis preview)
 *    from future self-hosted `FlowVoice` (Indic Parler-TTS GPU planned/unavailable locally).
 *  - Uses licensed local procedural / synth tracks or user-uploaded files — never scrapes
 *    or downloads copyrighted external music/SFX.
 */

export type VoiceEngineOption = {
  id: string;
  label: string;
  language: "en" | "te" | "hi";
  provider: "browser_preview" | "flowvoice_planned" | "elevenlabs_commercial";
  gender: "female" | "male" | "neutral";
  styleTags: string[];
  availableLocally: boolean;
  notes: string;
};

export type AudioTrackItem = {
  id: string;
  trackKind: "voiceover" | "music" | "sfx";
  title: string;
  language?: "en" | "te" | "hi";
  startMs: number;
  durationMs: number;
  trimStartMs: number;
  trimEndMs: number;
  volume: number; // 0..1.5
  fadeInMs: number;
  fadeOutMs: number;
  duckUnderSpeech: boolean;
  muted: boolean;
  solo: boolean;
  sourceUrl?: string;
  waveformPeaks: number[];
};

export type AudioMixSettings = {
  normalizeLoudness: boolean;
  targetLufs: -16 | -14 | -18;
  duckAmountDb: number;
  exportFormat: "wav" | "mp3" | "aac";
};

export const VOICE_LIBRARY_CATALOG: readonly VoiceEngineOption[] = [
  {
    id: "te-priya-warm",
    label: "Priya — Warm Telugu Storyteller",
    language: "te",
    provider: "flowvoice_planned",
    gender: "female",
    styleTags: ["Documentary", "Storytelling", "Clear"],
    availableLocally: false,
    notes: "Future FlowVoice (Indic Parler-TTS GPU). Preview uses browser speechSynthesis if Telugu voice is installed.",
  },
  {
    id: "te-kiran-news",
    label: "Kiran — Telugu Tech Explainer",
    language: "te",
    provider: "flowvoice_planned",
    gender: "male",
    styleTags: ["Tech", "Educational", "Crisp"],
    availableLocally: false,
    notes: "Future FlowVoice (Indic Parler-TTS GPU) adapter slot.",
  },
  {
    id: "hi-ananya-calm",
    label: "Ananya — Hindi Narrative Calm",
    language: "hi",
    provider: "flowvoice_planned",
    gender: "female",
    styleTags: ["Narrative", "Podcast", "Warm"],
    availableLocally: false,
    notes: "Future FlowVoice Indic TTS slot.",
  },
  {
    id: "hi-arjun-bold",
    label: "Arjun — Hindi Trailer & Promo",
    language: "hi",
    provider: "flowvoice_planned",
    gender: "male",
    styleTags: ["Bold", "Promo", "High Energy"],
    availableLocally: false,
    notes: "Future FlowVoice Indic TTS slot.",
  },
  {
    id: "en-maya-studio",
    label: "Maya — English Creator Narration",
    language: "en",
    provider: "browser_preview",
    gender: "female",
    styleTags: ["Creator", "Tutorial", "Engaging"],
    availableLocally: true,
    notes: "Local browser speech preview or commercial ElevenLabs when live key is approved.",
  },
  {
    id: "en-rohan-doc",
    label: "Rohan — Indian English Documentary",
    language: "en",
    provider: "elevenlabs_commercial",
    gender: "male",
    styleTags: ["Documentary", "Authoritative"],
    availableLocally: false,
    notes: "Commercial API option (disabled in ₹0 dev mode unless explicitly authorized).",
  },
];

export type LocalSynthTrackPreset = {
  id: string;
  label: string;
  kind: "music" | "sfx";
  mood: string;
  bpm?: number;
  defaultDurationSec: number;
  frequenciesHz: number[];
  licenseNotice: string;
};

export const LOCAL_ROYALTY_FREE_SYNTH_LIBRARY: readonly LocalSynthTrackPreset[] = [
  {
    id: "bgm_lofi_creator",
    label: "Soft Ambient Pad (Lo-Fi Focus)",
    kind: "music",
    mood: "Warm",
    bpm: 86,
    defaultDurationSec: 8,
    frequenciesHz: [220, 277.18, 329.63],
    licenseNotice: "Locally synthesized royalty-free CreatorFlowAI tone stem.",
  },
  {
    id: "bgm_doc_pulse",
    label: "Documentary Bed (Subtle Pulse)",
    kind: "music",
    mood: "Documentary",
    bpm: 100,
    defaultDurationSec: 8,
    frequenciesHz: [146.83, 220, 293.66],
    licenseNotice: "Locally synthesized royalty-free CreatorFlowAI tone stem.",
  },
  {
    id: "sfx_whoosh_rise",
    label: "Transition Whoosh Rise",
    kind: "sfx",
    mood: "Transition",
    defaultDurationSec: 0.8,
    frequenciesHz: [180, 520],
    licenseNotice: "Locally synthesized royalty-free transition cue.",
  },
  {
    id: "sfx_pop_notify",
    label: "UI Crisp Chime",
    kind: "sfx",
    mood: "UI",
    defaultDurationSec: 0.5,
    frequenciesHz: [587.33, 880],
    licenseNotice: "Locally synthesized royalty-free notification cue.",
  },
];

export function generateDeterministicPeaks(seed: string, barCount = 48): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const peaks: number[] = [];
  for (let i = 0; i < barCount; i++) {
    hash = Math.imul(hash ^ (i + 17), 1664525) + 1013904223;
    const norm = ((hash >>> 0) % 75) / 100 + 0.2;
    peaks.push(Number(norm.toFixed(2)));
  }
  return peaks;
}

/**
 * Pure PCM 16-bit WAV generator in memory (browser & Node safe without FFmpeg)
 * so UI waveform previews always produce real audible WAV blobs locally at ₹0 cost.
 */
export function buildSyntheticWavBytes(input: {
  frequenciesHz: number[];
  durationSec: number;
  sampleRate?: number;
  amplitude?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
}): Uint8Array<ArrayBuffer> {
  const sampleRate = input.sampleRate ?? 44100;
  const numChannels = 2;
  const totalSamples = Math.max(100, Math.round(input.durationSec * sampleRate));
  const dataSize = totalSamples * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const amp = input.amplitude ?? 0.28;
  const fadeInSamples = Math.round((input.fadeInSec ?? 0.08) * sampleRate);
  const fadeOutSamples = Math.round((input.fadeOutSec ?? 0.12) * sampleRate);
  const freqs = input.frequenciesHz.length > 0 ? input.frequenciesHz : [440];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let sum = 0;
    for (const f of freqs) sum += Math.sin(2 * Math.PI * f * t);
    let sample = (sum / freqs.length) * amp;
    if (fadeInSamples > 0 && i < fadeInSamples) sample *= i / fadeInSamples;
    if (fadeOutSamples > 0 && i > totalSamples - fadeOutSamples) {
      sample *= Math.max(0, (totalSamples - i) / fadeOutSamples);
    }
    const pcm = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
    const byteOffset = 44 + i * numChannels * 2;
    view.setInt16(byteOffset, pcm, true);
    view.setInt16(byteOffset + 2, pcm, true);
  }

  return new Uint8Array(buffer);
}
