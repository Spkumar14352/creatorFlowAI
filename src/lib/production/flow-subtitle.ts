/**
 * FlowSubtitle — Deterministic Subtitle Engine & Multilingual Track Manager.
 *
 * Truthfulness rules:
 *  - Parses, validates, splits, merges, shifts, and formats SRT / VTT / ASS / plain text.
 *  - Preserves Unicode Telugu (తెలుగు), Hindi (हिन्दी), and English text verbatim.
 *  - Keeps per-language subtitle tracks independent without overwriting the source track.
 *  - Automated speech-to-text / Whisper word-level alignment sits behind an explicit
 *    adapter contract and NEVER fabricates fake word-level timestamps when unavailable.
 */

export type SubtitleLanguage = "en" | "te" | "hi";

export type SubtitleStyleConfig = {
  fontFamily: string;
  fontSizePx: number;
  primaryColor: string;
  outlineColor: string;
  backgroundColor: string;
  backgroundOpacity: number; // 0..1
  outlineWidth: number; // 0..6
  position: "top" | "middle" | "bottom";
  marginVPx: number;
  uppercase: boolean;
  animation: "none" | "fade" | "pop" | "typewriter" | "karaoke" | "slide";
};

export type SubtitleWordTiming = {
  word: string;
  startMs: number;
  endMs: number;
  source: "stt_verified";
};

export type SubtitleCue = {
  id: string;
  index: number;
  startMs: number;
  endMs: number;
  text: string;
  words?: SubtitleWordTiming[];
};

export type SubtitleTrackSet = {
  projectId: string;
  rawVisualMasterId?: string | null;
  sourceLanguage: SubtitleLanguage;
  style: SubtitleStyleConfig;
  tracks: Partial<Record<SubtitleLanguage, SubtitleCue[]>>;
};

export type SubtitleValidationIssue = {
  cueId: string;
  code: "negative_time" | "invalid_range" | "overlap" | "empty_text" | "too_fast_reading_speed";
  message: string;
};

export function defaultSubtitleStyleForLanguage(language: SubtitleLanguage): SubtitleStyleConfig {
  const fontFamily =
    language === "te"
      ? "Noto Sans Telugu"
      : language === "hi"
        ? "Noto Sans Devanagari"
        : "Noto Sans";
  return {
    fontFamily,
    fontSizePx: 28,
    primaryColor: "#FFFFFF",
    outlineColor: "#0B0D14",
    backgroundColor: "#000000",
    backgroundOpacity: 0.65,
    outlineWidth: 2,
    position: "bottom",
    marginVPx: 42,
    uppercase: false,
    animation: "fade",
  };
}

export function formatSrtTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3_600_000);
  const minutes = Math.floor((clamped % 3_600_000) / 60_000);
  const seconds = Math.floor((clamped % 60_000) / 1000);
  const millis = clamped % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

export function formatVttTimestamp(ms: number): string {
  return formatSrtTimestamp(ms).replace(",", ".");
}

export function formatAssTimestamp(ms: number): string {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3_600_000);
  const minutes = Math.floor((clamped % 3_600_000) / 60_000);
  const seconds = Math.floor((clamped % 60_000) / 1000);
  const centis = Math.floor((clamped % 1000) / 10);
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
}

export function parseTimestampToMs(raw: string): number {
  const trimmed = raw.trim().replace(",", ".");
  const parts = trimmed.split(":");
  if (parts.length < 2 || parts.length > 3) {
    throw new Error(`Invalid subtitle timestamp "${raw}"`);
  }
  const hasHours = parts.length === 3;
  const hours = hasHours ? Number(parts[0]) : 0;
  const mins = Number(hasHours ? parts[1] : parts[0]);
  const secParts = (hasHours ? parts[2] : parts[1]).split(".");
  const secs = Number(secParts[0]);
  const millis = secParts[1] ? Number(secParts[1].padEnd(3, "0").slice(0, 3)) : 0;
  if ([hours, mins, secs, millis].some((n) => Number.isNaN(n) || n < 0)) {
    throw new Error(`Malformed timestamp components in "${raw}"`);
  }
  return ((hours * 60 + mins) * 60 + secs) * 1000 + millis;
}

export function parseSrtOrVtt(content: string): SubtitleCue[] {
  const normalized = content.replace(/\r\n/g, "\n").replace(/^WEBVTT[^\n]*\n+/i, "").trim();
  if (!normalized) return [];

  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trimEnd());
    const timingLineIdx = lines.findIndex((l) => l.includes("-->"));
    if (timingLineIdx === -1) continue;
    const timingMatch = lines[timingLineIdx].match(/([^\s]+)\s+-->\s+([^\s]+)/);
    if (!timingMatch) continue;
    const startMs = parseTimestampToMs(timingMatch[1]);
    const endMs = parseTimestampToMs(timingMatch[2]);
    const text = lines
      .slice(timingLineIdx + 1)
      .join("\n")
      .trim();
    const index = cues.length + 1;
    cues.push({
      id: `cue_${index}_${startMs}`,
      index,
      startMs,
      endMs,
      text,
    });
  }
  return normalizeSubtitleCues(cues);
}

/**
 * Build evenly timed cues from plain script text ONLY at cue/sentence granularity.
 * Explicitly omits `words` so word-level karaoke timing is never fabricated.
 */
export function buildCuesFromPlainText(text: string, totalDurationMs: number): SubtitleCue[] {
  const segments = text
    .replace(/\r\n/g, "\n")
    .split(/\n+|(?<=[.!?।])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
  if (segments.length === 0) return [];

  const total = Math.max(1000, Math.round(totalDurationMs));
  const sliceMs = Math.max(500, Math.floor(total / segments.length));
  return segments.map((seg, i) => {
    const startMs = i * sliceMs;
    const endMs = i === segments.length - 1 ? total : Math.min(total, (i + 1) * sliceMs - 60);
    return {
      id: `cue_${i + 1}_${startMs}`,
      index: i + 1,
      startMs,
      endMs: Math.max(startMs + 250, endMs),
      text: seg,
    };
  });
}

export function normalizeSubtitleCues(cues: SubtitleCue[]): SubtitleCue[] {
  return [...cues]
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs)
    .map((c, idx) => ({
      ...c,
      index: idx + 1,
      startMs: Math.max(0, Math.round(c.startMs)),
      endMs: Math.max(Math.round(c.startMs) + 100, Math.round(c.endMs)),
    }));
}

export function validateSubtitleCues(cues: SubtitleCue[]): {
  valid: boolean;
  issues: SubtitleValidationIssue[];
} {
  const issues: SubtitleValidationIssue[] = [];
  const sorted = [...cues].sort((a, b) => a.startMs - b.startMs);

  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    if (c.startMs < 0 || c.endMs < 0) {
      issues.push({ cueId: c.id, code: "negative_time", message: `Cue #${c.index} has negative timing.` });
    }
    if (c.endMs <= c.startMs) {
      issues.push({
        cueId: c.id,
        code: "invalid_range",
        message: `Cue #${c.index} end time must exceed start time.`,
      });
    }
    if (!c.text.trim()) {
      issues.push({ cueId: c.id, code: "empty_text", message: `Cue #${c.index} has empty text.` });
    }
    const prev = i > 0 ? sorted[i - 1] : null;
    if (prev && c.startMs < prev.endMs) {
      issues.push({
        cueId: c.id,
        code: "overlap",
        message: `Cue #${c.index} (${c.startMs}ms) overlaps previous cue end (${prev.endMs}ms).`,
      });
    }
    const durationSec = Math.max(0.1, (c.endMs - c.startMs) / 1000);
    if (c.text.length / durationSec > 38) {
      issues.push({
        cueId: c.id,
        code: "too_fast_reading_speed",
        message: `Cue #${c.index} reading speed exceeds 38 chars/sec.`,
      });
    }
  }

  return {
    valid: issues.filter((x) => x.code !== "too_fast_reading_speed").length === 0,
    issues,
  };
}

export function fixOverlaps(cues: SubtitleCue[]): SubtitleCue[] {
  const sorted = [...cues].sort((a, b) => a.startMs - b.startMs);
  const fixed: SubtitleCue[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const curr = { ...sorted[i] };
    if (i > 0) {
      const prev = fixed[i - 1];
      if (curr.startMs < prev.endMs) {
        if (curr.startMs + 200 <= prev.endMs) {
          curr.startMs = prev.endMs + 20;
        } else {
          prev.endMs = Math.max(prev.startMs + 100, curr.startMs - 20);
        }
      }
    }
    curr.endMs = Math.max(curr.startMs + 200, curr.endMs);
    curr.index = i + 1;
    fixed.push(curr);
  }
  return fixed;
}

export function splitSubtitleCue(cues: SubtitleCue[], cueId: string): SubtitleCue[] {
  const idx = cues.findIndex((c) => c.id === cueId);
  if (idx === -1) return cues;
  const target = cues[idx];
  if (target.endMs - target.startMs < 300) {
    throw new Error("Cue is too short to split");
  }
  const midMs = Math.round((target.startMs + target.endMs) / 2);
  const words = target.text.trim().split(/\s+/);
  const splitWord = Math.max(1, Math.ceil(words.length / 2));
  const leftText = words.length > 1 ? words.slice(0, splitWord).join(" ") : target.text;
  const rightText = words.length > 1 ? words.slice(splitWord).join(" ") : target.text;

  const first: SubtitleCue = { ...target, endMs: midMs - 20, text: leftText };
  const second: SubtitleCue = {
    id: `${target.id}_split_${Math.random().toString(36).slice(2, 6)}`,
    index: target.index + 1,
    startMs: midMs + 20,
    endMs: target.endMs,
    text: rightText,
  };

  return normalizeSubtitleCues([...cues.slice(0, idx), first, second, ...cues.slice(idx + 1)]);
}

export function mergeWithNextCue(cues: SubtitleCue[], cueId: string): SubtitleCue[] {
  const sorted = normalizeSubtitleCues(cues);
  const idx = sorted.findIndex((c) => c.id === cueId);
  if (idx === -1 || idx >= sorted.length - 1) return sorted;
  const curr = sorted[idx];
  const next = sorted[idx + 1];
  const merged: SubtitleCue = {
    ...curr,
    endMs: next.endMs,
    text: `${curr.text.trim()} ${next.text.trim()}`.trim(),
  };
  return normalizeSubtitleCues([...sorted.slice(0, idx), merged, ...sorted.slice(idx + 2)]);
}

export function shiftSubtitleTiming(cues: SubtitleCue[], offsetMs: number): SubtitleCue[] {
  return normalizeSubtitleCues(
    cues.map((c) => ({
      ...c,
      startMs: Math.max(0, c.startMs + offsetMs),
      endMs: Math.max(100, c.endMs + offsetMs),
    })),
  );
}

export function exportSrt(cues: SubtitleCue[], uppercase = false): string {
  return normalizeSubtitleCues(cues)
    .map((c, idx) => {
      const text = uppercase ? c.text.toUpperCase() : c.text;
      return `${idx + 1}\n${formatSrtTimestamp(c.startMs)} --> ${formatSrtTimestamp(c.endMs)}\n${text}`;
    })
    .join("\n\n")
    .concat("\n");
}

export function exportVtt(cues: SubtitleCue[], uppercase = false): string {
  const body = normalizeSubtitleCues(cues)
    .map((c, idx) => {
      const text = uppercase ? c.text.toUpperCase() : c.text;
      return `${idx + 1}\n${formatVttTimestamp(c.startMs)} --> ${formatVttTimestamp(c.endMs)}\n${text}`;
    })
    .join("\n\n");
  return `WEBVTT\n\n${body}\n`;
}

function hexToAssBgr(hex: string, alpha01 = 1): string {
  const clean = hex.replace("#", "").padStart(6, "0");
  const r = clean.slice(0, 2).toUpperCase();
  const g = clean.slice(2, 4).toUpperCase();
  const b = clean.slice(4, 6).toUpperCase();
  // ASS alpha: 00 = opaque, FF = transparent
  const assAlpha = Math.round((1 - Math.min(1, Math.max(0, alpha01))) * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return `&H${assAlpha}${b}${g}${r}`;
}

export function exportAss(
  cues: SubtitleCue[],
  style: SubtitleStyleConfig,
  videoSize: { width: number; height: number } = { width: 1280, height: 720 },
): string {
  const alignment = style.position === "top" ? 8 : style.position === "middle" ? 5 : 2;
  const primaryColour = hexToAssBgr(style.primaryColor, 1);
  const outlineColour = hexToAssBgr(style.outlineColor, 1);
  const backColour = hexToAssBgr(style.backgroundColor, style.backgroundOpacity);
  const borderStyle = style.backgroundOpacity > 0.05 ? 3 : 1;

  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${videoSize.width}`,
    `PlayResY: ${videoSize.height}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,${style.fontFamily},${style.fontSizePx},${primaryColour},${primaryColour},${outlineColour},${backColour},-1,0,0,0,100,100,0,0,${borderStyle},${style.outlineWidth},0,${alignment},36,36,${style.marginVPx},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const events = normalizeSubtitleCues(cues).map((c) => {
    const rawText = (style.uppercase ? c.text.toUpperCase() : c.text).replace(/\r?\n/g, "\\N");
    const animTag = style.animation === "fade" ? "{\\fad(120,120)}" : "";
    return `Dialogue: 0,${formatAssTimestamp(c.startMs)},${formatAssTimestamp(c.endMs)},Default,,0,0,0,,${animTag}${rawText}`;
  });

  return [...header, ...events].join("\n").concat("\n");
}

/**
 * Create independent EN/TE/HI subtitle track set preserving original source text.
 */
export function createMultilingualSubtitleTracks(input: {
  projectId: string;
  rawVisualMasterId?: string | null;
  sourceLanguage: SubtitleLanguage;
  enText?: string;
  teText?: string;
  hiText?: string;
  durationMs: number;
}): SubtitleTrackSet {
  const tracks: Partial<Record<SubtitleLanguage, SubtitleCue[]>> = {};
  if (input.enText?.trim()) tracks.en = buildCuesFromPlainText(input.enText, input.durationMs);
  if (input.teText?.trim()) tracks.te = buildCuesFromPlainText(input.teText, input.durationMs);
  if (input.hiText?.trim()) tracks.hi = buildCuesFromPlainText(input.hiText, input.durationMs);

  return {
    projectId: input.projectId,
    rawVisualMasterId: input.rawVisualMasterId ?? null,
    sourceLanguage: input.sourceLanguage,
    style: defaultSubtitleStyleForLanguage(input.sourceLanguage),
    tracks,
  };
}

/**
 * Honest STT Adapter boundary (Future Whisper / IndicConformer).
 */
export type SttTranscriptionStatus =
  | { available: false; engineId: "flow-subtitle"; reason: string; supportsWordTimings: false }
  | { available: true; engineId: "flow-subtitle"; cues: SubtitleCue[]; supportsWordTimings: boolean };

export function checkAutomatedSttAvailability(envConfigured: boolean): SttTranscriptionStatus {
  if (!envConfigured) {
    return {
      available: false,
      engineId: "flow-subtitle",
      reason:
        "Automated STT (faster-whisper / IndicConformer) is not configured locally. Import SRT/VTT or generate timed cues from script.",
      supportsWordTimings: false,
    };
  }
  return {
    available: false,
    engineId: "flow-subtitle",
    reason: "Local STT worker not running in offline CPU mode.",
    supportsWordTimings: false,
  };
}
