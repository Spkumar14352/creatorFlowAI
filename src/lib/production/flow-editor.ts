/**
 * FlowEditor — Versioned Multi-Track Non-Destructive Timeline Composition Engine.
 *
 * Pure TypeScript, zero DOM dependencies, integer millisecond timing for lossless
 * split/trim/reorder accuracy across Video, Overlay, Subtitle, Dialogue,
 * Voiceover, Music, and SFX tracks.
 */

export type AspectRatioPreset = "16:9" | "9:16" | "1:1" | "4:5";
export type ResolutionPreset = "480p" | "720p" | "1080p";
export type TrackKind = "video" | "overlay" | "subtitle" | "dialogue" | "voiceover" | "music" | "sfx";
export type TransitionType = "hard_cut" | "fade_in" | "fade_out" | "cross_dissolve";
export type LocalizationLanguage = "en" | "te" | "hi";

export type ClipTransform = {
  xPct: number; // -100..100 offset %
  yPct: number; // -100..100 offset %
  scale: number; // 0.1..4
  rotationDeg: number; // -180..180
  opacity: number; // 0..1
  speed: number; // 0.25..4
  crop: {
    topPct: number;
    rightPct: number;
    bottomPct: number;
    leftPct: number;
  };
};

export type TextOverlayConfig = {
  text: string;
  fontSizePx: number;
  color: string;
  backgroundColor?: string;
  xPct: number;
  yPct: number;
  isWatermark?: boolean;
};

export type TimelineClip = {
  id: string;
  trackId: string;
  kind: TrackKind;
  label: string;
  sourceAssetId?: string;
  sourcePath?: string;
  sourceKind?: "image" | "video" | "audio" | "text" | "subtitle";
  startMs: number;
  durationMs: number;
  trimStartMs: number;
  sourceDurationMs?: number;
  colorTag?: string;
  transform: ClipTransform;
  transitionIn: { type: TransitionType; durationMs: number };
  transitionOut: { type: TransitionType; durationMs: number };
  volume: number; // 0..1.5
  fadeInMs: number;
  fadeOutMs: number;
  duckUnderSpeech?: boolean;
  textOverlay?: TextOverlayConfig;
  language?: LocalizationLanguage;
  locked?: boolean;
  muted?: boolean;
};

export type TimelineTrack = {
  id: string;
  kind: TrackKind;
  name: string;
  order: number;
  muted: boolean;
  solo: boolean;
  locked: boolean;
  volume: number; // 0..1.5
};

export type TimelineComposition = {
  id: string;
  projectId: string;
  rawVisualMasterId: string | null;
  title: string;
  version: number;
  aspectRatio: AspectRatioPreset;
  resolution: ResolutionPreset;
  fps: 24 | 25 | 30;
  language: LocalizationLanguage;
  tracks: TimelineTrack[];
  clips: TimelineClip[];
  updatedAt: string;
};

export type TimelineHistoryState = {
  past: TimelineComposition[];
  present: TimelineComposition;
  future: TimelineComposition[];
  maxEntries: number;
};

export type FlowRenderSceneSpec = {
  clipId: string;
  sourcePath: string;
  sourceKind: "image" | "video";
  durationSec: number;
  trimStartSec: number;
  transitionOut: { type: TransitionType; durationSec: number };
  transform: ClipTransform;
};

export type FlowRenderAudioSpec = {
  clipId: string;
  trackKind: "dialogue" | "voiceover" | "music" | "sfx";
  sourcePath: string;
  startSec: number;
  durationSec: number;
  trimStartSec: number;
  volume: number;
  fadeInSec: number;
  fadeOutSec: number;
  duckUnderSpeech: boolean;
};

export type FlowRenderOverlaySpec = {
  clipId: string;
  text: string;
  startSec: number;
  endSec: number;
  xPct: number;
  yPct: number;
  fontSizePx: number;
  color: string;
  isWatermark: boolean;
};

export type FlowRenderSpec = {
  compositionId: string;
  version: number;
  width: number;
  height: number;
  fps: number;
  totalDurationSec: number;
  isRawVisualMaster: boolean;
  language: LocalizationLanguage;
  scenes: FlowRenderSceneSpec[];
  audioClips: FlowRenderAudioSpec[];
  overlays: FlowRenderOverlaySpec[];
};

const RESOLUTION_LONG_EDGE: Record<ResolutionPreset, number> = {
  "480p": 854,
  "720p": 1280,
  "1080p": 1920,
};

export function resolveDimensions(
  aspectRatio: AspectRatioPreset,
  resolution: ResolutionPreset,
): { width: number; height: number } {
  const shortEdge = resolution === "480p" ? 480 : resolution === "720p" ? 720 : 1080;
  const longEdge = RESOLUTION_LONG_EDGE[resolution];
  const makeEven = (v: number) => Math.max(2, Math.round(v / 2) * 2);

  switch (aspectRatio) {
    case "16:9":
      return { width: makeEven(longEdge), height: makeEven(shortEdge) };
    case "9:16":
      return { width: makeEven(shortEdge), height: makeEven(longEdge) };
    case "1:1":
      return { width: makeEven(shortEdge), height: makeEven(shortEdge) };
    case "4:5":
      return { width: makeEven(shortEdge), height: makeEven((shortEdge * 5) / 4) };
  }
}

export function defaultClipTransform(): ClipTransform {
  return {
    xPct: 0,
    yPct: 0,
    scale: 1,
    rotationDeg: 0,
    opacity: 1,
    speed: 1,
    crop: { topPct: 0, rightPct: 0, bottomPct: 0, leftPct: 0 },
  };
}

export function createDefaultTracks(): TimelineTrack[] {
  return [
    { id: "v1", kind: "video", name: "Video (V1)", order: 0, muted: false, solo: false, locked: false, volume: 1 },
    { id: "v2", kind: "overlay", name: "Overlays & Brand (V2)", order: 1, muted: false, solo: false, locked: false, volume: 1 },
    { id: "s1", kind: "subtitle", name: "Subtitles (S1)", order: 2, muted: false, solo: false, locked: false, volume: 1 },
    { id: "d1", kind: "dialogue", name: "Dialogue (D1)", order: 3, muted: false, solo: false, locked: false, volume: 1 },
    { id: "vo", kind: "voiceover", name: "Voiceover (VO)", order: 4, muted: false, solo: false, locked: false, volume: 1 },
    { id: "m1", kind: "music", name: "Music (M1)", order: 5, muted: false, solo: false, locked: false, volume: 0.35 },
    { id: "fx", kind: "sfx", name: "SFX (A2)", order: 6, muted: false, solo: false, locked: false, volume: 0.75 },
  ];
}

export function createTimelineComposition(input: {
  id?: string;
  projectId: string;
  title: string;
  rawVisualMasterId?: string | null;
  aspectRatio?: AspectRatioPreset;
  resolution?: ResolutionPreset;
  fps?: 24 | 25 | 30;
  language?: LocalizationLanguage;
}): TimelineComposition {
  return {
    id: input.id ?? `comp_${Math.random().toString(36).slice(2, 10)}`,
    projectId: input.projectId,
    rawVisualMasterId: input.rawVisualMasterId ?? null,
    title: input.title,
    version: 1,
    aspectRatio: input.aspectRatio ?? "16:9",
    resolution: input.resolution ?? "720p",
    fps: input.fps ?? 24,
    language: input.language ?? "en",
    tracks: createDefaultTracks(),
    clips: [],
    updatedAt: new Date().toISOString(),
  };
}

function touchVersion(comp: TimelineComposition): TimelineComposition {
  return {
    ...comp,
    version: comp.version + 1,
    updatedAt: new Date().toISOString(),
  };
}

export function computeCompositionDurationMs(comp: TimelineComposition): number {
  let maxEnd = 0;
  for (const clip of comp.clips) {
    const end = clip.startMs + clip.durationMs;
    if (end > maxEnd) maxEnd = end;
  }
  return maxEnd;
}

export function addClip(
  comp: TimelineComposition,
  clipInput: Omit<TimelineClip, "transform" | "transitionIn" | "transitionOut" | "volume" | "fadeInMs" | "fadeOutMs" | "trimStartMs"> &
    Partial<Pick<TimelineClip, "transform" | "transitionIn" | "transitionOut" | "volume" | "fadeInMs" | "fadeOutMs" | "trimStartMs">>,
): TimelineComposition {
  const track = comp.tracks.find((t) => t.id === clipInput.trackId);
  if (!track) throw new Error(`Unknown track "${clipInput.trackId}"`);
  if (track.locked) throw new Error(`Track "${track.name}" is locked`);

  const clip: TimelineClip = {
    ...clipInput,
    startMs: Math.max(0, Math.round(clipInput.startMs)),
    durationMs: Math.max(100, Math.round(clipInput.durationMs)),
    trimStartMs: Math.max(0, Math.round(clipInput.trimStartMs ?? 0)),
    transform: clipInput.transform ?? defaultClipTransform(),
    transitionIn: clipInput.transitionIn ?? { type: "hard_cut", durationMs: 0 },
    transitionOut: clipInput.transitionOut ?? { type: "hard_cut", durationMs: 0 },
    volume: clipInput.volume ?? 1,
    fadeInMs: Math.max(0, Math.round(clipInput.fadeInMs ?? 0)),
    fadeOutMs: Math.max(0, Math.round(clipInput.fadeOutMs ?? 0)),
  };

  return touchVersion({
    ...comp,
    clips: [...comp.clips, clip].sort((a, b) => a.startMs - b.startMs),
  });
}

export function removeClip(comp: TimelineComposition, clipId: string): TimelineComposition {
  const target = comp.clips.find((c) => c.id === clipId);
  if (!target) return comp;
  const track = comp.tracks.find((t) => t.id === target.trackId);
  if (track?.locked || target.locked) {
    throw new Error("Cannot delete clip on a locked track");
  }
  return touchVersion({
    ...comp,
    clips: comp.clips.filter((c) => c.id !== clipId),
  });
}

export function updateClip(
  comp: TimelineComposition,
  clipId: string,
  patch: Partial<TimelineClip>,
): TimelineComposition {
  const existing = comp.clips.find((c) => c.id === clipId);
  if (!existing) throw new Error(`Clip "${clipId}" not found`);
  const track = comp.tracks.find((t) => t.id === existing.trackId);
  if (track?.locked || existing.locked) {
    throw new Error("Cannot edit locked clip or track");
  }

  return touchVersion({
    ...comp,
    clips: comp.clips
      .map((c) =>
        c.id === clipId
          ? {
              ...c,
              ...patch,
              startMs: patch.startMs !== undefined ? Math.max(0, Math.round(patch.startMs)) : c.startMs,
              durationMs:
                patch.durationMs !== undefined ? Math.max(100, Math.round(patch.durationMs)) : c.durationMs,
              trimStartMs:
                patch.trimStartMs !== undefined ? Math.max(0, Math.round(patch.trimStartMs)) : c.trimStartMs,
            }
          : c,
      )
      .sort((a, b) => a.startMs - b.startMs),
  });
}

export function splitClipAt(
  comp: TimelineComposition,
  clipId: string,
  splitOffsetMs: number,
): TimelineComposition {
  const clip = comp.clips.find((c) => c.id === clipId);
  if (!clip) throw new Error(`Clip "${clipId}" not found`);
  const track = comp.tracks.find((t) => t.id === clip.trackId);
  if (track?.locked || clip.locked) throw new Error("Track or clip is locked");

  const splitAt = Math.round(splitOffsetMs);
  if (splitAt <= clip.startMs + 100 || splitAt >= clip.startMs + clip.durationMs - 100) {
    throw new Error("Split point must leave at least 100ms on both segments");
  }

  const leftDurationMs = splitAt - clip.startMs;
  const rightDurationMs = clip.durationMs - leftDurationMs;
  const leftClip: TimelineClip = {
    ...clip,
    durationMs: leftDurationMs,
    transitionOut: { type: "hard_cut", durationMs: 0 },
  };
  const rightClip: TimelineClip = {
    ...clip,
    id: `${clip.id}_part2_${Math.random().toString(36).slice(2, 6)}`,
    label: `${clip.label} (Part 2)`,
    startMs: splitAt,
    durationMs: rightDurationMs,
    trimStartMs: clip.trimStartMs + leftDurationMs,
    transitionIn: { type: "hard_cut", durationMs: 0 },
  };

  return touchVersion({
    ...comp,
    clips: [...comp.clips.filter((c) => c.id !== clipId), leftClip, rightClip].sort(
      (a, b) => a.startMs - b.startMs,
    ),
  });
}

export function trimClip(
  comp: TimelineComposition,
  clipId: string,
  edges: { trimStartDeltaMs?: number; durationMs?: number },
): TimelineComposition {
  const clip = comp.clips.find((c) => c.id === clipId);
  if (!clip) throw new Error(`Clip "${clipId}" not found`);

  const deltaStart = Math.round(edges.trimStartDeltaMs ?? 0);
  const nextTrimStart = Math.max(0, clip.trimStartMs + deltaStart);
  const actualDelta = nextTrimStart - clip.trimStartMs;
  const nextStart = Math.max(0, clip.startMs + actualDelta);
  const candidateDuration =
    edges.durationMs !== undefined ? Math.round(edges.durationMs) : clip.durationMs - actualDelta;
  const clampedDuration = Math.max(100, candidateDuration);

  return updateClip(comp, clipId, {
    startMs: nextStart,
    trimStartMs: nextTrimStart,
    durationMs: clampedDuration,
  });
}

export function moveClip(
  comp: TimelineComposition,
  clipId: string,
  newStartMs: number,
  targetTrackId?: string,
): TimelineComposition {
  const clip = comp.clips.find((c) => c.id === clipId);
  if (!clip) throw new Error(`Clip "${clipId}" not found`);
  const nextTrackId = targetTrackId ?? clip.trackId;
  const track = comp.tracks.find((t) => t.id === nextTrackId);
  if (!track) throw new Error(`Target track "${nextTrackId}" not found`);
  if (track.locked) throw new Error(`Target track "${track.name}" is locked`);

  return updateClip(comp, clipId, {
    trackId: nextTrackId,
    kind: track.kind,
    startMs: Math.max(0, Math.round(newStartMs)),
  });
}

export function duplicateClip(comp: TimelineComposition, clipId: string): TimelineComposition {
  const clip = comp.clips.find((c) => c.id === clipId);
  if (!clip) throw new Error(`Clip "${clipId}" not found`);
  const copy: TimelineClip = {
    ...clip,
    id: `${clip.id}_copy_${Math.random().toString(36).slice(2, 6)}`,
    label: `${clip.label} (Copy)`,
    startMs: clip.startMs + clip.durationMs,
  };
  return touchVersion({
    ...comp,
    clips: [...comp.clips, copy].sort((a, b) => a.startMs - b.startMs),
  });
}

export function reorderVideoTrackClips(
  comp: TimelineComposition,
  orderedClipIds: string[],
): TimelineComposition {
  const videoClips = comp.clips.filter((c) => c.trackId === "v1");
  const byId = new Map(videoClips.map((c) => [c.id, c]));
  let cursor = 0;
  const reordered: TimelineClip[] = [];

  for (const id of orderedClipIds) {
    const c = byId.get(id);
    if (!c) continue;
    reordered.push({ ...c, startMs: cursor });
    cursor += c.durationMs;
    byId.delete(id);
  }
  for (const c of byId.values()) {
    reordered.push({ ...c, startMs: cursor });
    cursor += c.durationMs;
  }

  return touchVersion({
    ...comp,
    clips: [...comp.clips.filter((c) => c.trackId !== "v1"), ...reordered].sort(
      (a, b) => a.startMs - b.startMs,
    ),
  });
}

export function toggleTrackFlag(
  comp: TimelineComposition,
  trackId: string,
  flag: "muted" | "solo" | "locked",
): TimelineComposition {
  return touchVersion({
    ...comp,
    tracks: comp.tracks.map((t) => (t.id === trackId ? { ...t, [flag]: !t[flag] } : t)),
  });
}

export function validateComposition(comp: TimelineComposition): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (comp.clips.length === 0) errors.push("Timeline has no clips.");
  const seenTracks = new Set(comp.tracks.map((t) => t.id));
  for (const clip of comp.clips) {
    if (!seenTracks.has(clip.trackId)) errors.push(`Clip ${clip.id} references missing track ${clip.trackId}.`);
    if (clip.startMs < 0) errors.push(`Clip ${clip.id} has negative startMs.`);
    if (clip.durationMs <= 0) errors.push(`Clip ${clip.id} has non-positive durationMs.`);
    if (clip.transform.opacity < 0 || clip.transform.opacity > 1) {
      errors.push(`Clip ${clip.id} opacity out of [0,1].`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function createTimelineHistory(initial: TimelineComposition, maxEntries = 40): TimelineHistoryState {
  return { past: [], present: initial, future: [], maxEntries };
}

export function pushTimelineHistory(
  history: TimelineHistoryState,
  nextPresent: TimelineComposition,
): TimelineHistoryState {
  const nextPast = [...history.past, history.present].slice(-history.maxEntries);
  return {
    ...history,
    past: nextPast,
    present: nextPresent,
    future: [],
  };
}

export function undoTimeline(history: TimelineHistoryState): TimelineHistoryState {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    ...history,
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future].slice(0, history.maxEntries),
  };
}

export function redoTimeline(history: TimelineHistoryState): TimelineHistoryState {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    ...history,
    past: [...history.past, history.present].slice(-history.maxEntries),
    present: next,
    future: history.future.slice(1),
  };
}

/**
 * Derive an audio/language variant from a single reusable Raw Visual Master.
 * Visual clips (`v1` & branding overlays) stay locked/unchanged so zero video
 * re-generation happens.
 */
export function createLocalizationVariantComposition(
  rawMaster: TimelineComposition,
  options: {
    language: LocalizationLanguage;
    voiceoverClip?: {
      label: string;
      sourcePath: string;
      durationMs: number;
      sourceAssetId?: string;
    };
    musicClip?: {
      label: string;
      sourcePath: string;
      durationMs: number;
      volume?: number;
      duckUnderSpeech?: boolean;
    };
    brandTextOverlay?: string;
  },
): TimelineComposition {
  const preservedClips = rawMaster.clips
    .filter((c) => c.trackId === "v1" || (c.trackId === "v2" && !c.language))
    .map((c) => ({ ...c }));

  const visualDurationMs = preservedClips
    .filter((c) => c.trackId === "v1")
    .reduce((max, c) => Math.max(max, c.startMs + c.durationMs), 0);

  let next: TimelineComposition = {
    ...rawMaster,
    id: `${rawMaster.id}_lang_${options.language}`,
    rawVisualMasterId: rawMaster.rawVisualMasterId ?? rawMaster.id,
    title: `${rawMaster.title} [${options.language.toUpperCase()}]`,
    language: options.language,
    version: 1,
    clips: preservedClips,
    updatedAt: new Date().toISOString(),
  };

  if (options.voiceoverClip) {
    next = addClip(next, {
      id: `vo_${options.language}_${Math.random().toString(36).slice(2, 6)}`,
      trackId: "vo",
      kind: "voiceover",
      label: options.voiceoverClip.label,
      sourcePath: options.voiceoverClip.sourcePath,
      sourceAssetId: options.voiceoverClip.sourceAssetId,
      sourceKind: "audio",
      startMs: 0,
      durationMs: Math.min(options.voiceoverClip.durationMs, visualDurationMs || options.voiceoverClip.durationMs),
      language: options.language,
      volume: 1,
    });
  }

  if (options.musicClip) {
    next = addClip(next, {
      id: `bgm_${options.language}_${Math.random().toString(36).slice(2, 6)}`,
      trackId: "m1",
      kind: "music",
      label: options.musicClip.label,
      sourcePath: options.musicClip.sourcePath,
      sourceKind: "audio",
      startMs: 0,
      durationMs: visualDurationMs || options.musicClip.durationMs,
      volume: options.musicClip.volume ?? 0.35,
      fadeInMs: 400,
      fadeOutMs: 600,
      duckUnderSpeech: options.musicClip.duckUnderSpeech ?? true,
      language: options.language,
    });
  }

  if (options.brandTextOverlay) {
    next = addClip(next, {
      id: `brand_${options.language}_${Math.random().toString(36).slice(2, 6)}`,
      trackId: "v2",
      kind: "overlay",
      label: `${options.language.toUpperCase()} Brand Tag`,
      sourceKind: "text",
      startMs: 0,
      durationMs: visualDurationMs || 4000,
      language: options.language,
      textOverlay: {
        text: options.brandTextOverlay,
        fontSizePx: 26,
        color: "#FFFFFF",
        xPct: 50,
        yPct: 10,
        isWatermark: false,
      },
    });
  }

  return next;
}

export function toFlowRenderSpec(
  comp: TimelineComposition,
  options?: { rawVisualMasterOnly?: boolean },
): FlowRenderSpec {
  const { width, height } = resolveDimensions(comp.aspectRatio, comp.resolution);
  const trackMap = new Map(comp.tracks.map((t) => [t.id, t]));
  const anySolo = comp.tracks.some((t) => t.solo);
  const isRawMaster = Boolean(options?.rawVisualMasterOnly);

  const isTrackActive = (trackId: string) => {
    const t = trackMap.get(trackId);
    if (!t || t.muted) return false;
    if (anySolo && !t.solo && t.kind !== "video") return false;
    return true;
  };

  const scenes: FlowRenderSceneSpec[] = comp.clips
    .filter((c) => c.kind === "video" && !c.muted && Boolean(c.sourcePath))
    .sort((a, b) => a.startMs - b.startMs)
    .map((c) => ({
      clipId: c.id,
      sourcePath: c.sourcePath!,
      sourceKind: c.sourceKind === "video" ? "video" : "image",
      durationSec: Number((c.durationMs / 1000).toFixed(3)),
      trimStartSec: Number((c.trimStartMs / 1000).toFixed(3)),
      transitionOut: {
        type: c.transitionOut.type,
        durationSec: Number((c.transitionOut.durationMs / 1000).toFixed(3)),
      },
      transform: c.transform,
    }));

  const audioClips: FlowRenderAudioSpec[] = isRawMaster
    ? []
    : comp.clips
        .filter(
          (c) =>
            (c.kind === "dialogue" || c.kind === "voiceover" || c.kind === "music" || c.kind === "sfx") &&
            !c.muted &&
            isTrackActive(c.trackId) &&
            Boolean(c.sourcePath),
        )
        .map((c) => {
          const tVol = trackMap.get(c.trackId)?.volume ?? 1;
          return {
            clipId: c.id,
            trackKind: c.kind as "dialogue" | "voiceover" | "music" | "sfx",
            sourcePath: c.sourcePath!,
            startSec: Number((c.startMs / 1000).toFixed(3)),
            durationSec: Number((c.durationMs / 1000).toFixed(3)),
            trimStartSec: Number((c.trimStartMs / 1000).toFixed(3)),
            volume: Number((c.volume * tVol).toFixed(3)),
            fadeInSec: Number((c.fadeInMs / 1000).toFixed(3)),
            fadeOutSec: Number((c.fadeOutMs / 1000).toFixed(3)),
            duckUnderSpeech: Boolean(c.duckUnderSpeech),
          };
        });

  const overlays: FlowRenderOverlaySpec[] = comp.clips
    .filter(
      (c) =>
        c.kind === "overlay" &&
        !c.muted &&
        isTrackActive(c.trackId) &&
        Boolean(c.textOverlay?.text) &&
        (!isRawMaster || c.textOverlay?.isWatermark),
    )
    .map((c) => ({
      clipId: c.id,
      text: c.textOverlay!.text,
      startSec: Number((c.startMs / 1000).toFixed(3)),
      endSec: Number(((c.startMs + c.durationMs) / 1000).toFixed(3)),
      xPct: c.textOverlay!.xPct,
      yPct: c.textOverlay!.yPct,
      fontSizePx: c.textOverlay!.fontSizePx,
      color: c.textOverlay!.color,
      isWatermark: Boolean(c.textOverlay!.isWatermark),
    }));

  const totalDurationSec = Number((computeCompositionDurationMs(comp) / 1000).toFixed(3));

  return {
    compositionId: comp.id,
    version: comp.version,
    width,
    height,
    fps: comp.fps,
    totalDurationSec: Math.max(0.5, totalDurationSec),
    isRawVisualMaster: isRawMaster,
    language: comp.language,
    scenes,
    audioClips,
    overlays,
  };
}

// ---------------------------------------------------------------------------
// Phase 13 §15 — Timeline Integrity, Unsupported Effect Disclosure & Proxy Plan
// ---------------------------------------------------------------------------

export type TimelineIntegrityAudit = {
  isValidForExport: boolean;
  unsupportedEffectWarnings: string[];
  overlappingSubtitleWarnings: string[];
  missingSourceClipIds: string[];
};

export function auditTimelineIntegrity(comp: TimelineComposition): TimelineIntegrityAudit {
  const unsupportedEffectWarnings: string[] = [];
  const overlappingSubtitleWarnings: string[] = [];
  const missingSourceClipIds: string[] = [];

  for (const c of comp.clips) {
    if (c.muted) continue;
    if ((c.kind === "video" || c.kind === "dialogue" || c.kind === "voiceover" || c.kind === "music" || c.kind === "sfx") && !c.sourcePath) {
      missingSourceClipIds.push(c.id);
    }
    if (c.transform.speed !== 1) {
      unsupportedEffectWarnings.push(
        `Clip "${c.label}" (${c.id}) sets speed=${c.transform.speed}x; verify audio/time-remapping preset before final export.`,
      );
    }
    if (c.transform.rotationDeg !== 0) {
      unsupportedEffectWarnings.push(
        `Clip "${c.label}" (${c.id}) uses rotation=${c.transform.rotationDeg}deg; filter graph requires explicit transpose/rotate support.`,
      );
    }
    if (c.transitionOut.type === "cross_dissolve" && c.durationMs <= c.transitionOut.durationMs) {
      unsupportedEffectWarnings.push(
        `Clip "${c.label}" (${c.id}) has cross_dissolve (${c.transitionOut.durationMs}ms) >= clip duration (${c.durationMs}ms).`,
      );
    }
  }

  const subtitles = comp.clips
    .filter((c) => c.kind === "subtitle" && !c.muted)
    .sort((a, b) => a.startMs - b.startMs);
  for (let i = 1; i < subtitles.length; i += 1) {
    const prev = subtitles[i - 1];
    const curr = subtitles[i];
    if (prev.startMs + prev.durationMs > curr.startMs) {
      overlappingSubtitleWarnings.push(
        `Subtitles "${prev.label}" and "${curr.label}" overlap at ${curr.startMs}ms.`,
      );
    }
  }

  return {
    isValidForExport: missingSourceClipIds.length === 0,
    unsupportedEffectWarnings,
    overlappingSubtitleWarnings,
    missingSourceClipIds,
  };
}

export type TimelineLazyProxyPlan = {
  maxActiveFullResAssets: number;
  activeFullResClipIds: string[];
  lazyProxyClipIds: string[];
  preservesOriginalMedia: true;
};

export function buildTimelineLazyProxyPlan(
  comp: TimelineComposition,
  playheadMs = 0,
  maxActiveFullResAssets = 4,
): TimelineLazyProxyPlan {
  const cap = Math.max(1, Math.floor(maxActiveFullResAssets));
  const visualClips = comp.clips
    .filter((c) => c.kind === "video" && !c.muted && Boolean(c.sourcePath))
    .sort((a, b) => {
      const distA = Math.abs(a.startMs - playheadMs);
      const distB = Math.abs(b.startMs - playheadMs);
      return distA - distB;
    });

  return {
    maxActiveFullResAssets: cap,
    activeFullResClipIds: visualClips.slice(0, cap).map((c) => c.id),
    lazyProxyClipIds: visualClips.slice(cap).map((c) => c.id),
    preservesOriginalMedia: true,
  };
}
