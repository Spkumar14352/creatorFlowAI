/**
 * Shared Studio Models & Persistence Helpers for Phase 04 (Screens 05, 06, 07, 08, 10, 11).
 *
 * Unifies all six studios around the single existing `public.projects` / `public.characters`
 * architecture (with offline `localStorage` fallback when running unauthenticated/offline).
 * Zero duplicate project systems; preserves stable scene, chapter, script, and asset IDs.
 */
import type { QualityStrategy, ProductionMode } from "./contracts";
import type { MediaAssetRecord } from "./media-assets";

// ─────────────────────────────────────────────────────────────────────────────
// Screen 07: Script & Story Editor Models
// ─────────────────────────────────────────────────────────────────────────────

export type ScriptTemplateKind =
  | "educational"
  | "documentary"
  | "cinematic"
  | "mythology"
  | "kids_story"
  | "product_ad"
  | "youtube_tutorial"
  | "short_story"
  | "faceless"
  | "dialogue_animation";

export type ScriptSceneBlock = {
  id: string;
  chapterId: string;
  sceneNumber: number;
  title: string;
  heading: string;
  narration: string;
  dialogue: string;
  actionDescription: string;
  onScreenText: string;
  productionNotes: string;
  citations: string[];
  estimatedDurationSec: number;
  visualDescription: string;
  imageInstructions: string;
  videoInstructions: string;
  characterIds: string[];
  cameraDirection: string;
  lighting: string;
  transitionNote: string;
  subtitleText: string;
};

export type ScriptChapterBlock = {
  id: string;
  title: string;
  summary: string;
  order: number;
};

export type LocalizedScriptTrack = {
  language: "en" | "te" | "hi";
  title: string;
  scriptBody: string;
  narrationVersion: string;
  subtitleVersion: string;
  pronunciationGuidance: string;
  isNaturalSpokenAdaptation: boolean;
  updatedAt: string;
};

export type ScriptVersionSnapshot = {
  versionId: string;
  versionNumber: number;
  label: string;
  createdAt: string;
  createdByUserId: string;
  contentHash: string;
  chapters: ScriptChapterBlock[];
  scenes: ScriptSceneBlock[];
  rawText: string;
  status: "draft" | "review" | "approved";
};

export type ScriptDocument = {
  projectId: string;
  title: string;
  templateKind: ScriptTemplateKind;
  primaryLanguage: "en" | "te" | "hi";
  chapters: ScriptChapterBlock[];
  scenes: ScriptSceneBlock[];
  rawText: string;
  localizedTracks: Partial<Record<"en" | "te" | "hi", LocalizedScriptTrack>>;
  versions: ScriptVersionSnapshot[];
  status: "draft" | "review" | "approved";
  approvedVersionId: string | null;
  approvedContentHash: string | null;
  downstreamNeedsReview: boolean;
  lastSavedAt: string;
};

export function computeContentHash(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `h_${(hash >>> 0).toString(16)}`;
}

export function computeScriptMetrics(scenes: ScriptSceneBlock[], rawText = ""): {
  wordCount: number;
  readingSeconds: number;
  narrationSeconds: number;
  sceneDurationTotalSec: number;
} {
  const combined =
    scenes.map((s) => `${s.narration} ${s.dialogue}`.trim()).join(" ") || rawText;
  const words = combined.trim().split(/\s+/).filter(Boolean).length;
  const readingSeconds = Math.max(0, Math.round((words / 200) * 60));
  const narrationSeconds = Math.max(0, Math.round((words / 140) * 60));
  const sceneDurationTotalSec = scenes.reduce((acc, s) => acc + Math.max(1, s.estimatedDurationSec || 5), 0);
  return { wordCount: words, readingSeconds, narrationSeconds, sceneDurationTotalSec };
}

export function createInitialScriptDocument(opts: {
  projectId: string;
  title: string;
  topic?: string;
  language?: "en" | "te" | "hi";
  templateKind?: ScriptTemplateKind;
  userId?: string;
}): ScriptDocument {
  const lang = opts.language ?? "en";
  const chId = `ch_${crypto.randomUUID().slice(0, 8)}`;
  const sc1: ScriptSceneBlock = {
    id: `sc_${crypto.randomUUID().slice(0, 8)}`,
    chapterId: chId,
    sceneNumber: 1,
    title: "Opening Hook",
    heading: "SCENE 1 — OPENING HOOK",
    narration:
      lang === "te"
        ? `${opts.topic || opts.title} గురించి ప్రతి క్రియేటర్ తప్పక తెలుసుకోవాల్సిన ముఖ్యమైన రహస్యం ఇదే.`
        : lang === "hi"
          ? `${opts.topic || opts.title} के बारे में हर क्रिएटर को यह ज़रूरी तरीका जरूर जानना चाहिए।`
          : `Here is the breakthrough insight about ${opts.topic || opts.title} that saves creators hours every week.`,
    dialogue: "",
    actionDescription: "Dynamic opening visual introduces the core creator problem.",
    onScreenText: opts.title.slice(0, 42),
    productionNotes: "Crisp hook within first 4 seconds.",
    citations: [],
    estimatedDurationSec: 12,
    visualDescription: `High-contrast cinematic opening frame illustrating ${opts.topic || opts.title}.`,
    imageInstructions: `Cinematic wide angle, dramatic golden hour studio light, clean focal subject for ${opts.title}.`,
    videoInstructions: "Slow push-in camera motion, subtle depth of field.",
    characterIds: [],
    cameraDirection: "Wide Establishing · Slow Push-In",
    lighting: "Golden Hour Studio Rim Light",
    transitionNote: "Smooth dissolve",
    subtitleText: "",
  };
  sc1.subtitleText = sc1.narration;

  const sc2: ScriptSceneBlock = {
    id: `sc_${crypto.randomUUID().slice(0, 8)}`,
    chapterId: chId,
    sceneNumber: 2,
    title: "Core Explanation",
    heading: "SCENE 2 — CORE INSIGHT",
    narration:
      lang === "te"
        ? "సరైన వర్క్‌ఫ్లో మరియు ఆటోమేషన్‌తో కంటెంట్ నాణ్యతను సులభంగా పెంచవచ్చు."
        : lang === "hi"
          ? "सही वर्कफ़्लो और टूल्स की मदद से आप अपनी क्वालिटी और स्पीड दोनों बढ़ा सकते हैं।"
          : "By combining structured scripts, reusable visual masters, and smart quality routing, production stays consistent and affordable.",
    dialogue: "",
    actionDescription: "Step-by-step visual walkthrough of key concepts.",
    onScreenText: "Structured Workflow",
    productionNotes: "Leave lower-third safe zone for captions.",
    citations: [],
    estimatedDurationSec: 18,
    visualDescription: "Clean editorial composition highlighting workflow clarity and creative tools.",
    imageInstructions: "Medium shot, crisp studio lighting, uncluttered background.",
    videoInstructions: "Gentle pan across visual elements.",
    characterIds: [],
    cameraDirection: "Medium Shot · Pan Right",
    lighting: "Balanced Soft Key",
    transitionNote: "Cut on beat",
    subtitleText: "",
  };
  sc2.subtitleText = sc2.narration;

  const scenes = [sc1, sc2];
  const rawText = scenes.map((s) => `${s.heading}\n${s.narration}`).join("\n\n");
  const hash = computeContentHash(rawText);
  const now = new Date().toISOString();
  const v1: ScriptVersionSnapshot = {
    versionId: `ver_${crypto.randomUUID().slice(0, 8)}`,
    versionNumber: 1,
    label: "v1 · Initial Draft",
    createdAt: now,
    createdByUserId: opts.userId ?? "local",
    contentHash: hash,
    chapters: [{ id: chId, title: "Chapter 1: Main Story", summary: opts.topic || opts.title, order: 1 }],
    scenes,
    rawText,
    status: "draft",
  };

  return {
    projectId: opts.projectId,
    title: opts.title,
    templateKind: opts.templateKind ?? "educational",
    primaryLanguage: lang,
    chapters: v1.chapters,
    scenes,
    rawText,
    localizedTracks: {
      [lang]: {
        language: lang,
        title: opts.title,
        scriptBody: rawText,
        narrationVersion: scenes.map((s) => s.narration).join("\n"),
        subtitleVersion: scenes.map((s, idx) => `${idx + 1}. ${s.subtitleText || s.narration}`).join("\n"),
        pronunciationGuidance:
          lang === "te"
            ? "Use conversational Telugu cadence with clear pauses between clauses."
            : lang === "hi"
              ? "Use natural Hinglish-friendly conversational Hindi pacing."
              : "Neutral clear creator pacing (~140 wpm).",
        isNaturalSpokenAdaptation: true,
        updatedAt: now,
      },
    },
    versions: [v1],
    status: "draft",
    approvedVersionId: null,
    approvedContentHash: null,
    downstreamNeedsReview: false,
    lastSavedAt: now,
  };
}

export function saveScriptVersion(
  doc: ScriptDocument,
  userId: string,
  label?: string,
): ScriptDocument {
  const serialized = JSON.stringify({ scenes: doc.scenes, chapters: doc.chapters, rawText: doc.rawText });
  const hash = computeContentHash(serialized);
  const nextNum = (doc.versions[0]?.versionNumber ?? doc.versions.length) + 1;
  const now = new Date().toISOString();
  const modifiedSinceApproval = Boolean(doc.approvedContentHash && doc.approvedContentHash !== hash);
  const snap: ScriptVersionSnapshot = {
    versionId: `ver_${crypto.randomUUID().slice(0, 8)}`,
    versionNumber: nextNum,
    label: label ?? `v${nextNum} · Saved Edit`,
    createdAt: now,
    createdByUserId: userId,
    contentHash: hash,
    chapters: structuredClone(doc.chapters),
    scenes: structuredClone(doc.scenes),
    rawText: doc.rawText,
    status: modifiedSinceApproval ? "draft" : doc.status,
  };
  return {
    ...doc,
    versions: [snap, ...doc.versions].slice(0, 25),
    status: modifiedSinceApproval ? "draft" : doc.status,
    approvedVersionId: modifiedSinceApproval ? null : doc.approvedVersionId,
    downstreamNeedsReview: modifiedSinceApproval ? true : doc.downstreamNeedsReview,
    lastSavedAt: now,
  };
}

export function approveExactScriptVersion(doc: ScriptDocument, userId: string): ScriptDocument {
  const serialized = JSON.stringify({ scenes: doc.scenes, chapters: doc.chapters, rawText: doc.rawText });
  const hash = computeContentHash(serialized);
  const now = new Date().toISOString();
  const nextNum = (doc.versions[0]?.versionNumber ?? doc.versions.length) + 1;
  const approvedSnap: ScriptVersionSnapshot = {
    versionId: `ver_app_${crypto.randomUUID().slice(0, 8)}`,
    versionNumber: nextNum,
    label: `v${nextNum} · Approved`,
    createdAt: now,
    createdByUserId: userId,
    contentHash: hash,
    chapters: structuredClone(doc.chapters),
    scenes: structuredClone(doc.scenes),
    rawText: doc.rawText,
    status: "approved",
  };
  return {
    ...doc,
    status: "approved",
    approvedVersionId: approvedSnap.versionId,
    approvedContentHash: hash,
    downstreamNeedsReview: false,
    versions: [approvedSnap, ...doc.versions].slice(0, 25),
    lastSavedAt: now,
  };
}

export function restoreScriptVersion(doc: ScriptDocument, versionId: string): ScriptDocument {
  const target = doc.versions.find((v) => v.versionId === versionId);
  if (!target) return doc;
  const hash = computeContentHash(JSON.stringify({ scenes: target.scenes, chapters: target.chapters, rawText: target.rawText }));
  const isApprovedMatch = doc.approvedContentHash === hash;
  return {
    ...doc,
    chapters: structuredClone(target.chapters),
    scenes: structuredClone(target.scenes),
    rawText: target.rawText,
    status: isApprovedMatch ? "approved" : "draft",
    downstreamNeedsReview: !isApprovedMatch && Boolean(doc.approvedContentHash),
    lastSavedAt: new Date().toISOString(),
  };
}

export function buildNaturalTranslationTrack(
  doc: ScriptDocument,
  targetLang: "en" | "te" | "hi",
): LocalizedScriptTrack {
  const now = new Date().toISOString();
  const prefix =
    targetLang === "te"
      ? "[తెలుగు సహజ స్పోకెన్ అనువాదం · Mock]"
      : targetLang === "hi"
        ? "[हिन्दी स्वाभाविक स्क्रिप्ट रूपांतरण · Mock]"
        : "[English Natural Adaptation · Mock]";
  const lines = doc.scenes.map((s, idx) =>
    targetLang === "te"
      ? `${idx + 1}. (${s.title}) ఈ దృశ్యంలో: ${s.narration}`
      : targetLang === "hi"
        ? `${idx + 1}. (${s.title}) इस दृश्य में: ${s.narration}`
        : `${idx + 1}. (${s.title}) ${s.narration}`,
  );
  return {
    language: targetLang,
    title: doc.title,
    scriptBody: `${prefix}\n\n${lines.join("\n\n")}`,
    narrationVersion: lines.join("\n"),
    subtitleVersion: lines.join("\n"),
    pronunciationGuidance:
      targetLang === "te"
        ? "Spoken Telugu phrasing; stress key verbs naturally and avoid formal bookish sandhi."
        : targetLang === "hi"
          ? "Conversational Hindi cadence; keep English technical terms legible."
          : "Clear conversational broadcast pacing.",
    isNaturalSpokenAdaptation: true,
    updatedAt: now,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Screen 08: Storyboard & Blueprint Editor Models
// ─────────────────────────────────────────────────────────────────────────────

export type StoryboardSceneStatus =
  | "draft"
  | "script_ready"
  | "awaiting_approval"
  | "queued"
  | "generating_image"
  | "image_ready"
  | "generating_video"
  | "video_ready"
  | "review_required"
  | "approved"
  | "failed";

export type MediaVariation = {
  id: string;
  kind: "image" | "video";
  url: string;
  prompt: string;
  modelId: string;
  createdAt: string;
  isMock: boolean;
  isLocalSample?: boolean;
};

export type StoryboardScene = {
  id: string;
  chapterId: string;
  sceneNumber: number;
  title: string;
  description: string;
  narration: string;
  dialogue: string;
  imagePrompt: string;
  videoPrompt: string;
  negativePrompt: string;
  characterIds: string[];
  referenceAssetUrls: string[];
  cameraAngle: string;
  cameraMovement: string;
  shotType: string;
  lighting: string;
  motionIntensity: "subtle" | "moderate" | "dynamic";
  durationSec: number;
  visualStyle: string;
  providerId: string;
  modelId: string;
  resolution: string;
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  status: StoryboardSceneStatus;
  variations: MediaVariation[];
  selectedVariationId: string | null;
  outdatedAssets: boolean;
  approvedAssetVersion: string | null;
  snapshotHash: string;
  lastError?: string | null;
};

export type ProductionBlueprintExport = {
  projectId: string;
  title: string;
  scriptVersionId: string | null;
  chapters: ScriptChapterBlock[];
  scenes: StoryboardScene[];
  characterIds: string[];
  narrationLanguage: string;
  totalDurationSec: number;
  visualStyle: string;
  productionMode: ProductionMode;
  qualityStrategy: QualityStrategy;
  requiresApprovalBeforeRender: boolean;
  exportedAt: string;
};

export function convertScriptToStoryboardScenes(
  doc: ScriptDocument,
  defaults?: { visualStyle?: string; aspectRatio?: "16:9" | "9:16" | "1:1" | "4:5"; modelId?: string },
): StoryboardScene[] {
  return doc.scenes.map((sc, idx) => {
    const hash = computeContentHash(`${sc.imageInstructions}|${sc.videoInstructions}|${sc.narration}|${sc.estimatedDurationSec}`);
    return {
      id: sc.id, // preserve stable scene ID
      chapterId: sc.chapterId,
      sceneNumber: idx + 1,
      title: sc.title,
      description: sc.actionDescription || sc.visualDescription,
      narration: sc.narration,
      dialogue: sc.dialogue,
      imagePrompt: sc.imageInstructions || sc.visualDescription,
      videoPrompt: sc.videoInstructions || `${sc.cameraDirection}, ${sc.lighting}`,
      negativePrompt: "blurry, watermark, distorted hands, unreadable text",
      characterIds: [...sc.characterIds],
      referenceAssetUrls: [],
      cameraAngle: "Eye Level",
      cameraMovement: sc.cameraDirection || "Slow Push In",
      shotType: idx === 0 ? "Establishing Wide" : "Medium Shot",
      lighting: sc.lighting || "Cinematic Natural",
      motionIntensity: "moderate",
      durationSec: Math.max(2, sc.estimatedDurationSec || 6),
      visualStyle: defaults?.visualStyle ?? "cinematic",
      providerId: "flow-image",
      modelId: defaults?.modelId ?? "flowwriter-mock",
      resolution: "1280x720",
      aspectRatio: defaults?.aspectRatio ?? "16:9",
      status: doc.status === "approved" ? "script_ready" : "draft",
      variations: [],
      selectedVariationId: null,
      outdatedAssets: false,
      approvedAssetVersion: null,
      snapshotHash: hash,
      lastError: null,
    };
  });
}

/**
 * Updates one scene and performs selective invalidation: ONLY the edited scene
 * has its outputs marked outdated / status shifted to review_required if visuals existed,
 * leaving every unrelated approved scene untouched.
 */
export function updateSceneSelectively(
  scenes: StoryboardScene[],
  sceneId: string,
  patch: Partial<StoryboardScene>,
): StoryboardScene[] {
  const affectsVisuals =
    patch.imagePrompt !== undefined ||
    patch.videoPrompt !== undefined ||
    patch.negativePrompt !== undefined ||
    patch.characterIds !== undefined ||
    patch.visualStyle !== undefined ||
    patch.durationSec !== undefined;

  return scenes.map((sc) => {
    if (sc.id !== sceneId) return sc;
    const next: StoryboardScene = { ...sc, ...patch };
    next.snapshotHash = computeContentHash(
      `${next.imagePrompt}|${next.videoPrompt}|${next.narration}|${next.durationSec}`,
    );
    if (affectsVisuals && sc.variations.length > 0) {
      next.outdatedAssets = true;
      if (sc.status === "approved" || sc.status === "image_ready" || sc.status === "video_ready") {
        next.status = "review_required";
      }
      next.approvedAssetVersion = null;
    }
    return next;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Screen 06: Documentary Studio Models
// ─────────────────────────────────────────────────────────────────────────────

export type DocumentaryFormat =
  | "educational"
  | "historical"
  | "scientific"
  | "technology"
  | "nature"
  | "cultural"
  | "mythology"
  | "biographical";

export type ResearchProvenance =
  | "verified_source"
  | "user_provided"
  | "ai_suggestion"
  | "unverified_claim";

export type ResearchSourceItem = {
  id: string;
  title: string;
  url: string;
  retrievedAt: string;
  notes: string;
  provenance: ResearchProvenance;
  factCheckStatus: "verified" | "pending_check" | "flagged";
};

export type DocumentaryChapter = {
  id: string;
  order: number;
  title: string;
  sectionRole:
    | "hook"
    | "introduction"
    | "context"
    | "outline"
    | "main_narrative"
    | "key_developments"
    | "supporting_evidence"
    | "emotional_moment"
    | "conclusion"
    | "cta";
  summary: string;
  narrationDraft: string;
  estimatedDurationSec: number;
  isAiReconstruction: boolean;
  archivalNotes: string;
  musicMood: string;
  ambientSound: string;
  approved: boolean;
  scenes: StoryboardScene[];
};

export type DocumentaryProjectState = {
  projectId: string;
  title: string;
  topic: string;
  researchObjective: string;
  audience: string;
  language: "en" | "te" | "hi";
  targetDurationMin: number;
  visualStyle: string;
  narrationStyle: string;
  format: DocumentaryFormat;
  isFactual: boolean;
  platform: string;
  productionMode: ProductionMode;
  qualityStrategy: QualityStrategy;
  researchQuestions: string[];
  sources: ResearchSourceItem[];
  audienceAnalysis: string;
  researchSummary: string;
  chapters: DocumentaryChapter[];
  thumbnailStrategy: string;
  updatedAt: string;
};

export function createInitialDocumentaryState(opts: {
  projectId: string;
  title?: string;
  topic?: string;
  format?: DocumentaryFormat;
}): DocumentaryProjectState {
  const format = opts.format ?? "nature";
  const isFactual = format !== "mythology";
  const title = opts.title || "Natural Landscapes of the Eastern Ghats";
  const topic = opts.topic || "Biodiversity, waterfalls, ancient hills, and tribal ecology of the Eastern Ghats.";
  const ch1Id = `dch_${crypto.randomUUID().slice(0, 8)}`;
  const ch2Id = `dch_${crypto.randomUUID().slice(0, 8)}`;
  return {
    projectId: opts.projectId,
    title,
    topic,
    researchObjective: "Present an accurate, visually compelling documentary balancing geography and ecology.",
    audience: "Documentary & Nature Enthusiasts",
    language: "en",
    targetDurationMin: 12,
    visualStyle: "documentary",
    narrationStyle: "Documentary Narrator",
    format,
    isFactual,
    platform: "youtube",
    productionMode: "native",
    qualityStrategy: "economy",
    researchQuestions: [
      "What geological forces shaped the Eastern Ghats compared with the Western Ghats?",
      "Which endemic species and sacred groves depend on this mountain range?",
    ],
    sources: [
      {
        id: `src_${crypto.randomUUID().slice(0, 8)}`,
        title: "Sample Field Reference Fixture (Local Dev Test)",
        url: "https://example.org/eastern-ghats-ecology-fixture",
        retrievedAt: new Date().toISOString().slice(0, 10),
        notes: "User-provided/sample research fixture. Replace with verified field citations before publishing.",
        provenance: "user_provided",
        factCheckStatus: "pending_check",
      },
    ],
    audienceAnalysis: "Viewers aged 18-45 interested in Indian geography, heritage, and conservation.",
    researchSummary: "Discontinuous mountain chain along India's eastern coast spanning Odisha, Andhra Pradesh, Telangana, and Tamil Nadu.",
    chapters: [
      {
        id: ch1Id,
        order: 1,
        title: "Chapter 1: Ancient Ridges & First Light",
        sectionRole: "hook",
        summary: "Establishing aerial overview of misty valleys and older Precambrian rock formations.",
        narrationDraft:
          "Stretching along India's eastern seaboard lies one of the oldest and quietest mountain systems on Earth: the Eastern Ghats.",
        estimatedDurationSec: 180,
        isAiReconstruction: false,
        archivalNotes: "Use verified photography or explicitly labeled landscape recreations.",
        musicMood: "Warm Acoustic Ambient",
        ambientSound: "Morning breeze & distant forest birds",
        approved: false,
        scenes: [
          {
            id: `dsc_${crypto.randomUUID().slice(0, 8)}`,
            chapterId: ch1Id,
            sceneNumber: 1,
            title: "Sunrise Over Misty Ridges",
            description: "Wide aerial sweep of green valleys bathed in sunrise mist.",
            narration: "Older than the Himalayas, these broken ridges hold millennia of water and life.",
            dialogue: "",
            imagePrompt: "Editorial nature photography of misty Eastern Ghats mountain ridges at sunrise, realistic, no text",
            videoPrompt: "Slow aerial push over misty forest canopy",
            negativePrompt: "watermark, cartoon, artificial glow",
            characterIds: [],
            referenceAssetUrls: [],
            cameraAngle: "Aerial High Angle",
            cameraMovement: "Slow Push In",
            shotType: "Establishing Wide",
            lighting: "Golden Morning Mist",
            motionIntensity: "subtle",
            durationSec: 12,
            visualStyle: "documentary",
            providerId: "flow-image",
            modelId: "flowwriter-mock",
            resolution: "1920x1080",
            aspectRatio: "16:9",
            status: "draft",
            variations: [],
            selectedVariationId: null,
            outdatedAssets: false,
            approvedAssetVersion: null,
            snapshotHash: "doc_ch1_s1",
          },
        ],
      },
      {
        id: ch2Id,
        order: 2,
        title: "Chapter 2: Waterfalls, Sacred Groves & Living Ecology",
        sectionRole: "main_narrative",
        summary: "Explore seasonal cascades, medicinal flora, and community conservation.",
        narrationDraft:
          "From seasonal monsoon cascades in the agency hills to sacred groves guarded for generations, life adapts to every slope.",
        estimatedDurationSec: 240,
        isAiReconstruction: true,
        archivalNotes: "AI-reconstructed habitat views must carry on-screen visualization disclosure.",
        musicMood: "Reflective Strings",
        ambientSound: "Flowing stream & leaves",
        approved: false,
        scenes: [],
      },
    ],
    thumbnailStrategy: "Contrast mist-filled valley sunrise with bold 3-word geographic title.",
    updatedAt: new Date().toISOString(),
  };
}

export function calculateDocumentaryTotals(doc: DocumentaryProjectState): {
  totalDurationSec: number;
  totalWordsEstimate: number;
  totalScenes: number;
  chapterCount: number;
} {
  const totalDurationSec = doc.chapters.reduce((sum, ch) => sum + Math.max(0, ch.estimatedDurationSec), 0);
  const words = doc.chapters
    .map((c) => c.narrationDraft)
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const totalScenes = doc.chapters.reduce((sum, c) => sum + c.scenes.length, 0);
  return {
    totalDurationSec,
    totalWordsEstimate: words,
    totalScenes,
    chapterCount: doc.chapters.length,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Screen 11: Reusable Character Studio Models
// ─────────────────────────────────────────────────────────────────────────────

export type CharacterCategory = "human" | "animated" | "animal" | "mascot" | "talking_object";

export type CharacterReferenceViewKey =
  | "front"
  | "side"
  | "three_quarter"
  | "full_body"
  | "closeup"
  | "neutral"
  | "expression_happy"
  | "pose_action"
  | "clothing_alt";

export type CharacterVersionRecord = {
  versionId: string;
  versionNumber: number;
  savedAt: string;
  appearanceSummary: string;
  clothing: string;
};

export type StudioCharacter = {
  id: string;
  ownerId: string;
  name: string;
  category: CharacterCategory;
  role: string;
  backstory: string;
  appearance: string;
  faceTraits: string;
  hairstyle: string;
  clothing: string;
  accessories: string;
  bodyProportions: string;
  artStyle: string;
  defaultExpressions: string[];
  defaultPoses: string[];
  voicePreference: string;
  status: "draft" | "approved" | "archived";
  favorite: boolean;
  referenceSheet: Partial<Record<CharacterReferenceViewKey, { assetId: string; url: string; approved: boolean }>>;
  usedInProjectIds: string[];
  referencedAssetIds: string[];
  versions: CharacterVersionRecord[];
  isRealPersonLikeness: boolean;
  consentAttested: boolean;
  provenanceNote: string;
  /** Truthfulness: consistency percentage is null unless externally measured. */
  measuredSimilarityMethod: string | null;
  updatedAt: string;
};

export function createNewStudioCharacter(opts: {
  ownerId: string;
  name: string;
  category?: CharacterCategory;
  artStyle?: string;
}): StudioCharacter {
  const now = new Date().toISOString();
  const id = `chr_${crypto.randomUUID().slice(0, 8)}`;
  return {
    id,
    ownerId: opts.ownerId,
    name: opts.name,
    category: opts.category ?? "animated",
    role: "Educational Host / Guide",
    backstory: "Friendly studio mascot designed for multilingual explainer videos.",
    appearance: "Warm approachable expression, bright eyes, expressive posture.",
    faceTraits: "Clean symmetrical stylized features, friendly smile lines.",
    hairstyle: "Short neat stylized dark hair",
    clothing: "Electric-violet creator hoodie with subtle teal pocket pin",
    accessories: "Minimal wireless mic lapel",
    bodyProportions: "3:4 stylized balanced silhouette",
    artStyle: opts.artStyle ?? "pixar",
    defaultExpressions: ["Friendly Neutral", "Curiously Explaining", "Excited Discovery"],
    defaultPoses: ["Standing Greeting", "Pointing at Board", "Close-up Narrating"],
    voicePreference: "Warm Conversational",
    status: "draft",
    favorite: false,
    referenceSheet: {},
    usedInProjectIds: [],
    referencedAssetIds: [],
    versions: [
      {
        versionId: `cv_${crypto.randomUUID().slice(0, 6)}`,
        versionNumber: 1,
        savedAt: now,
        appearanceSummary: "Initial character design",
        clothing: "Electric-violet creator hoodie with subtle teal pocket pin",
      },
    ],
    isRealPersonLikeness: false,
    consentAttested: false,
    provenanceNote: "Original fictional character definition",
    measuredSimilarityMethod: null,
    updatedAt: now,
  };
}

export function canDeleteStudioCharacter(
  character: StudioCharacter,
  requestorUserId: string,
  allAssets: Pick<MediaAssetRecord, "assetId" | "parentAssetIds">[] = [],
): { allowed: boolean; reason?: string } {
  if (character.ownerId !== requestorUserId) {
    return { allowed: false, reason: "Unauthorized: character belongs to another user." };
  }
  if (character.usedInProjectIds.length > 0) {
    return {
      allowed: false,
      reason: `Character is referenced by ${character.usedInProjectIds.length} active project(s). Remove project links or archive instead.`,
    };
  }
  const hasLinkedChildAssets = allAssets.some((a) =>
    a.parentAssetIds.some((pid) => character.referencedAssetIds.includes(pid)),
  );
  if (hasLinkedChildAssets) {
    return {
      allowed: false,
      reason: "Character reference assets are still linked to derived scene/image outputs.",
    };
  }
  return { allowed: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// Screen 10: Non-Destructive Image Lineage & Local Operation Classification
// ─────────────────────────────────────────────────────────────────────────────

export type LocalDeterministicImageOp =
  | "crop_square"
  | "crop_16_9"
  | "resize_half"
  | "rotate_90"
  | "flip_h"
  | "flip_v"
  | "brightness_boost";

export type StudioImageVersion = {
  id: string;
  parentId: string | null;
  url: string;
  prompt: string;
  operation: LocalDeterministicImageOp | "ai_generate" | "ai_bg_remove" | "ai_inpaint" | "ai_outpaint" | "ai_upscale" | "mock_generate";
  isAiOperation: boolean;
  creditsUsed: number;
  width: number;
  height: number;
  modelId: string;
  licenseInfo: string;
  projectId?: string | null;
  sceneId?: string | null;
  favorite?: boolean;
  createdAt: string;
};

export function createDerivedImageRecord(opts: {
  source: StudioImageVersion;
  derivedUrl: string;
  operation: StudioImageVersion["operation"];
  width: number;
  height: number;
  isAiOperation: boolean;
  creditsUsed: number;
  modelId?: string;
}): StudioImageVersion {
  return {
    id: `img_${crypto.randomUUID().slice(0, 8)}`,
    parentId: opts.source.id,
    url: opts.derivedUrl,
    prompt: `${opts.source.prompt} [${opts.operation}]`,
    operation: opts.operation,
    isAiOperation: opts.isAiOperation,
    creditsUsed: opts.creditsUsed,
    width: opts.width,
    height: opts.height,
    modelId: opts.modelId ?? (opts.isAiOperation ? opts.source.modelId : "local-canvas-2d"),
    licenseInfo: opts.source.licenseInfo,
    projectId: opts.source.projectId ?? null,
    sceneId: opts.source.sceneId ?? null,
    favorite: false,
    createdAt: new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared Workspace Local Store Helpers (Browser + Test Safe)
// ─────────────────────────────────────────────────────────────────────────────

export function readWorkspaceRecord<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeWorkspaceRecord<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage quota failures */
  }
}
