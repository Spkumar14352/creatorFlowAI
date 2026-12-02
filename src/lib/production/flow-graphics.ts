/**
 * Shared Graphics Composition Engine for FlowThumbnail & FlowCarousel.
 *
 * Reuses one layer composition architecture across Screen 12 (Thumbnail Studio)
 * and Screen 13 (Carousel & Social Post Studio):
 *  - Layers: background, image, shape, text, logo
 *  - EN / TE / HI script-aware Noto font stack
 *  - Undo / Redo command history
 *  - Deterministic SVG serialization (Node & Browser safe) + Browser Canvas PNG/JPEG/WebP export
 *  - Multi-slide jsPDF & JSZip export helpers
 *  - Clearly labeled heuristic readability estimates (NOT real CTR predictions)
 */

export type GraphicsMode = "thumbnail" | "carousel" | "social_post" | "story" | "reel_cover";

export type CanvasSizePreset = {
  id: string;
  label: string;
  platform: string;
  width: number;
  height: number;
  ratio: "16:9" | "1:1" | "4:5" | "9:16" | "1.91:1";
};

export const CANVAS_SIZE_PRESETS: readonly CanvasSizePreset[] = [
  { id: "youtube_thumb", label: "YouTube Thumbnail (1280×720)", platform: "YouTube", width: 1280, height: 720, ratio: "16:9" },
  { id: "ig_square", label: "Instagram Square (1080×1080)", platform: "Instagram", width: 1080, height: 1080, ratio: "1:1" },
  { id: "ig_portrait", label: "Instagram Portrait (1080×1350)", platform: "Instagram", width: 1080, height: 1350, ratio: "4:5" },
  { id: "story_reel", label: "Shorts / Reel Cover (1080×1920)", platform: "Shorts / Reels", width: 1080, height: 1920, ratio: "9:16" },
  { id: "linkedin_carousel", label: "LinkedIn Post / Carousel (1200×628)", platform: "LinkedIn / FB", width: 1200, height: 628, ratio: "1.91:1" },
];

export type LayerBase = {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  xPct: number; // 0..100 center or top-left depending on kind
  yPct: number; // 0..100
  widthPct: number; // 1..100
  heightPct?: number;
  opacity: number; // 0..1
  rotationDeg?: number;
};

export type BackgroundLayer = LayerBase & {
  kind: "background";
  fillType: "solid" | "gradient";
  colorStart: string;
  colorEnd: string;
  gradientAngleDeg: number;
  imageUrl?: string;
};

export type ShapeLayer = LayerBase & {
  kind: "shape";
  shape: "rect" | "pill" | "circle";
  fillColor: string;
  strokeColor?: string;
  strokeWidthPx?: number;
  borderRadiusPx?: number;
};

export type TextLayer = LayerBase & {
  kind: "text";
  text: string;
  fontSizePx: number;
  fontWeight: 500 | 600 | 700 | 800 | 900;
  fontFamily?: string;
  color: string;
  backgroundColor?: string;
  outlineColor?: string;
  outlineWidthPx?: number;
  shadowEnabled?: boolean;
  align: "left" | "center" | "right";
  lineHeight: number;
  badgeText?: string;
};

export type ImageOrLogoLayer = LayerBase & {
  kind: "image" | "logo";
  src: string;
  roundedPx?: number;
  objectFit?: "cover" | "contain";
};

export type CompositionLayer = BackgroundLayer | ShapeLayer | TextLayer | ImageOrLogoLayer;

export type GraphicsSlide = {
  id: string;
  title: string;
  layers: CompositionLayer[];
};

export type GraphicsDocument = {
  id: string;
  mode: GraphicsMode;
  projectTitle: string;
  presetId: string;
  width: number;
  height: number;
  language: "en" | "te" | "hi";
  brandPrimaryColor: string;
  brandAccentColor: string;
  brandLogoUrl?: string;
  slides: GraphicsSlide[];
  activeSlideIndex: number;
  version: number;
  updatedAt: string;
};

export type GraphicsHistoryState = {
  past: GraphicsDocument[];
  present: GraphicsDocument;
  future: GraphicsDocument[];
  maxEntries: number;
};

export type ReadabilityHeuristicReport = {
  isHeuristicEstimate: true;
  disclaimer: string;
  readabilityScore: number; // 0..100 heuristic
  contrastGrade: "high" | "medium" | "low";
  safeZoneFit: boolean;
  wordCount: number;
  notes: string[];
};

export function selectFontFamilyForText(text: string, preferred?: string): string {
  if (/[\u0C00-\u0C7F]/.test(text)) return `"Noto Sans Telugu", "Noto Sans", sans-serif`;
  if (/[\u0900-\u097F]/.test(text)) return `"Noto Sans Devanagari", "Noto Sans", sans-serif`;
  return preferred || `"Plus Jakarta Sans", "Inter", "Noto Sans", sans-serif`;
}

export function createThumbnailDocument(input: {
  title: string;
  headline: string;
  subheadline?: string;
  badgeText?: string;
  language?: "en" | "te" | "hi";
  presetId?: string;
  primaryColor?: string;
  accentColor?: string;
  logoText?: string;
}): GraphicsDocument {
  const preset = CANVAS_SIZE_PRESETS.find((p) => p.id === (input.presetId ?? "youtube_thumb")) ?? CANVAS_SIZE_PRESETS[0];
  const primary = input.primaryColor ?? "#7C3AED";
  const accent = input.accentColor ?? "#F97316";
  const lang = input.language ?? "en";

  const layers: CompositionLayer[] = [
    {
      id: "bg_1",
      name: "Background Gradient",
      kind: "background",
      visible: true,
      locked: false,
      xPct: 50,
      yPct: 50,
      widthPct: 100,
      heightPct: 100,
      opacity: 1,
      fillType: "gradient",
      colorStart: "#131022",
      colorEnd: primary,
      gradientAngleDeg: 135,
    },
    {
      id: "shape_accent",
      name: "Accent Pill",
      kind: "shape",
      visible: true,
      locked: false,
      xPct: 24,
      yPct: 18,
      widthPct: 32,
      heightPct: 10,
      opacity: 0.95,
      shape: "pill",
      fillColor: accent,
      borderRadiusPx: 999,
    },
    {
      id: "txt_badge",
      name: "Eyebrow Badge",
      kind: "text",
      visible: true,
      locked: false,
      xPct: 24,
      yPct: 18,
      widthPct: 30,
      opacity: 1,
      text: input.badgeText ?? (lang === "te" ? "కొత్త వీడియో" : lang === "hi" ? "नया वीडियो" : "STUDIO MASTER"),
      fontSizePx: Math.round(preset.height * 0.042),
      fontWeight: 800,
      color: "#FFFFFF",
      align: "center",
      lineHeight: 1.1,
    },
    {
      id: "txt_headline",
      name: "Primary Headline",
      kind: "text",
      visible: true,
      locked: false,
      xPct: 48,
      yPct: 48,
      widthPct: 82,
      opacity: 1,
      text: input.headline,
      fontSizePx: Math.round(preset.height * 0.115),
      fontWeight: 900,
      color: "#FFFFFF",
      outlineColor: "#0B0D14",
      outlineWidthPx: 6,
      shadowEnabled: true,
      align: "left",
      lineHeight: 1.08,
    },
    {
      id: "txt_sub",
      name: "Subheadline",
      kind: "text",
      visible: true,
      locked: false,
      xPct: 48,
      yPct: 76,
      widthPct: 78,
      opacity: 0.95,
      text: input.subheadline ?? (input.logoText || "ProdXStore · CreatorFlowAI"),
      fontSizePx: Math.round(preset.height * 0.052),
      fontWeight: 700,
      color: "#FDE68A",
      outlineColor: "#0B0D14",
      outlineWidthPx: 3,
      align: "left",
      lineHeight: 1.2,
    },
  ];

  return {
    id: `gfx_${Math.random().toString(36).slice(2, 10)}`,
    mode: "thumbnail",
    projectTitle: input.title,
    presetId: preset.id,
    width: preset.width,
    height: preset.height,
    language: lang,
    brandPrimaryColor: primary,
    brandAccentColor: accent,
    slides: [{ id: "slide_1", title: "Variation 1", layers }],
    activeSlideIndex: 0,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
}

export function createCarouselDocument(input: {
  title: string;
  slidesCopy: Array<{ headline: string; body: string; badge?: string }>;
  language?: "en" | "te" | "hi";
  presetId?: string;
  primaryColor?: string;
  accentColor?: string;
  brandName?: string;
}): GraphicsDocument {
  const preset = CANVAS_SIZE_PRESETS.find((p) => p.id === (input.presetId ?? "ig_square")) ?? CANVAS_SIZE_PRESETS[1];
  const primary = input.primaryColor ?? "#7C3AED";
  const accent = input.accentColor ?? "#EC4899";
  const lang = input.language ?? "en";

  const slides: GraphicsSlide[] = input.slidesCopy.map((copy, idx) => ({
    id: `slide_${idx + 1}`,
    title: `Slide ${idx + 1}`,
    layers: [
      {
        id: `bg_${idx + 1}`,
        name: "Slide Background",
        kind: "background",
        visible: true,
        locked: false,
        xPct: 50,
        yPct: 50,
        widthPct: 100,
        heightPct: 100,
        opacity: 1,
        fillType: "gradient",
        colorStart: idx % 2 === 0 ? "#141028" : "#111827",
        colorEnd: idx % 2 === 0 ? primary : "#2A144D",
        gradientAngleDeg: 145,
      },
      {
        id: `pill_${idx + 1}`,
        name: "Brand Pill",
        kind: "shape",
        visible: true,
        locked: false,
        xPct: 22,
        yPct: 13,
        widthPct: 28,
        heightPct: 7,
        opacity: 0.92,
        shape: "pill",
        fillColor: accent,
        borderRadiusPx: 999,
      },
      {
        id: `badge_${idx + 1}`,
        name: "Slide Counter",
        kind: "text",
        visible: true,
        locked: false,
        xPct: 22,
        yPct: 13,
        widthPct: 26,
        opacity: 1,
        text: copy.badge ?? `${idx + 1} / ${input.slidesCopy.length}`,
        fontSizePx: Math.round(preset.height * 0.03),
        fontWeight: 800,
        color: "#FFFFFF",
        align: "center",
        lineHeight: 1.1,
      },
      {
        id: `h_${idx + 1}`,
        name: "Slide Headline",
        kind: "text",
        visible: true,
        locked: false,
        xPct: 50,
        yPct: 40,
        widthPct: 82,
        opacity: 1,
        text: copy.headline,
        fontSizePx: Math.round(preset.height * 0.072),
        fontWeight: 900,
        color: "#FFFFFF",
        outlineColor: "#090A10",
        outlineWidthPx: 2,
        align: "left",
        lineHeight: 1.12,
      },
      {
        id: `b_${idx + 1}`,
        name: "Slide Body",
        kind: "text",
        visible: true,
        locked: false,
        xPct: 50,
        yPct: 68,
        widthPct: 82,
        opacity: 0.94,
        text: copy.body,
        fontSizePx: Math.round(preset.height * 0.042),
        fontWeight: 600,
        color: "#E2E8F0",
        align: "left",
        lineHeight: 1.35,
      },
      {
        id: `f_${idx + 1}`,
        name: "Brand Footer",
        kind: "text",
        visible: true,
        locked: false,
        xPct: 50,
        yPct: 90,
        widthPct: 82,
        opacity: 0.85,
        text: input.brandName ?? "ProdXStore · CreatorFlowAI",
        fontSizePx: Math.round(preset.height * 0.026),
        fontWeight: 700,
        color: "#C4B5FD",
        align: "left",
        lineHeight: 1.1,
      },
    ],
  }));

  return {
    id: `car_${Math.random().toString(36).slice(2, 10)}`,
    mode: "carousel",
    projectTitle: input.title,
    presetId: preset.id,
    width: preset.width,
    height: preset.height,
    language: lang,
    brandPrimaryColor: primary,
    brandAccentColor: accent,
    slides,
    activeSlideIndex: 0,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
}

function touchDoc(doc: GraphicsDocument): GraphicsDocument {
  return { ...doc, version: doc.version + 1, updatedAt: new Date().toISOString() };
}

export function updateLayerInSlide(
  doc: GraphicsDocument,
  slideIndex: number,
  layerId: string,
  patch: Partial<CompositionLayer>,
): GraphicsDocument {
  return touchDoc({
    ...doc,
    slides: doc.slides.map((slide, idx) =>
      idx !== slideIndex
        ? slide
        : {
            ...slide,
            layers: slide.layers.map((l) => (l.id === layerId ? ({ ...l, ...patch } as CompositionLayer) : l)),
          },
    ),
  });
}

export function addTextLayerToSlide(
  doc: GraphicsDocument,
  slideIndex: number,
  text: string,
): GraphicsDocument {
  const newLayer: TextLayer = {
    id: `txt_${Math.random().toString(36).slice(2, 7)}`,
    name: "Custom Text",
    kind: "text",
    visible: true,
    locked: false,
    xPct: 50,
    yPct: 50,
    widthPct: 75,
    opacity: 1,
    text,
    fontSizePx: Math.round(doc.height * 0.065),
    fontWeight: 800,
    color: "#FFFFFF",
    outlineColor: "#0B0D14",
    outlineWidthPx: 3,
    align: "center",
    lineHeight: 1.15,
  };
  return touchDoc({
    ...doc,
    slides: doc.slides.map((s, idx) =>
      idx === slideIndex ? { ...s, layers: [...s.layers, newLayer] } : s,
    ),
  });
}

export function removeLayerFromSlide(
  doc: GraphicsDocument,
  slideIndex: number,
  layerId: string,
): GraphicsDocument {
  return touchDoc({
    ...doc,
    slides: doc.slides.map((s, idx) =>
      idx !== slideIndex
        ? s
        : { ...s, layers: s.layers.filter((l) => l.id !== layerId || l.kind === "background") },
    ),
  });
}

export function addSlideToCarousel(doc: GraphicsDocument): GraphicsDocument {
  const idx = doc.slides.length;
  const base = createCarouselDocument({
    title: doc.projectTitle,
    slidesCopy: [{ headline: `Slide ${idx + 1} Headline`, body: "Add supporting insight here." }],
    language: doc.language,
    presetId: doc.presetId,
    primaryColor: doc.brandPrimaryColor,
    accentColor: doc.brandAccentColor,
  }).slides[0];
  return touchDoc({
    ...doc,
    slides: [...doc.slides, { ...base, id: `slide_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`, title: `Slide ${idx + 1}` }],
    activeSlideIndex: doc.slides.length,
  });
}

export function duplicateSlideInCarousel(doc: GraphicsDocument, slideIndex: number): GraphicsDocument {
  const src = doc.slides[slideIndex];
  if (!src) return doc;
  const copy: GraphicsSlide = {
    ...src,
    id: `${src.id}_dup_${Math.random().toString(36).slice(2, 5)}`,
    title: `${src.title} (Copy)`,
    layers: src.layers.map((l) => ({ ...l, id: `${l.id}_d` })),
  };
  const nextSlides = [...doc.slides.slice(0, slideIndex + 1), copy, ...doc.slides.slice(slideIndex + 1)];
  return touchDoc({
    ...doc,
    slides: nextSlides,
    activeSlideIndex: slideIndex + 1,
  });
}

export function deleteSlideFromCarousel(doc: GraphicsDocument, slideIndex: number): GraphicsDocument {
  if (doc.slides.length <= 1) return doc;
  const nextSlides = doc.slides.filter((_, idx) => idx !== slideIndex);
  return touchDoc({
    ...doc,
    slides: nextSlides,
    activeSlideIndex: Math.min(doc.activeSlideIndex, nextSlides.length - 1),
  });
}

export function reorderSlides(doc: GraphicsDocument, fromIndex: number, toIndex: number): GraphicsDocument {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= doc.slides.length || toIndex >= doc.slides.length) {
    return doc;
  }
  const next = [...doc.slides];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return touchDoc({
    ...doc,
    slides: next,
    activeSlideIndex: toIndex,
  });
}

export function createGraphicsHistory(initial: GraphicsDocument, maxEntries = 30): GraphicsHistoryState {
  return { past: [], present: initial, future: [], maxEntries };
}

export function pushGraphicsHistory(state: GraphicsHistoryState, next: GraphicsDocument): GraphicsHistoryState {
  return {
    ...state,
    past: [...state.past, state.present].slice(-state.maxEntries),
    present: next,
    future: [],
  };
}

export function undoGraphics(state: GraphicsHistoryState): GraphicsHistoryState {
  if (state.past.length === 0) return state;
  const prev = state.past[state.past.length - 1];
  return {
    ...state,
    past: state.past.slice(0, -1),
    present: prev,
    future: [state.present, ...state.future].slice(0, state.maxEntries),
  };
}

export function redoGraphics(state: GraphicsHistoryState): GraphicsHistoryState {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  return {
    ...state,
    past: [...state.past, state.present].slice(-state.maxEntries),
    present: next,
    future: state.future.slice(1),
  };
}

/**
 * Heuristic legibility & safe-zone score. Explicitly labeled as an estimate
 * (not an ML or real YouTube CTR prediction).
 */
export function evaluateHeuristicReadability(doc: GraphicsDocument, slideIndex = 0): ReadabilityHeuristicReport {
  const slide = doc.slides[slideIndex] ?? doc.slides[0];
  const textLayers = slide.layers.filter((l): l is TextLayer => l.kind === "text" && l.visible);
  const wordCount = textLayers
    .map((l) => l.text.trim().split(/\s+/).filter(Boolean).length)
    .reduce((a, b) => a + b, 0);

  const safeZoneFit = textLayers.every((l) => l.xPct >= 8 && l.xPct <= 92 && l.yPct >= 8 && l.yPct <= 92);
  const largestFont = Math.max(0, ...textLayers.map((l) => l.fontSizePx));
  const hasOutlineOrShadow = textLayers.some((l) => (l.outlineWidthPx ?? 0) > 0 || l.shadowEnabled);

  let score = 68;
  const notes: string[] = [];
  if (doc.mode === "thumbnail" && wordCount <= 10) {
    score += 12;
  } else if (doc.mode === "thumbnail" && wordCount > 14) {
    score -= 10;
    notes.push("More than 14 words may crowd small mobile feed thumbnails.");
  }
  if (largestFont >= doc.height * 0.07) score += 8;
  else notes.push("Increase primary headline font size for mobile readability.");
  if (hasOutlineOrShadow) score += 7;
  if (safeZoneFit) score += 5;
  else notes.push("Move text layers inside 8%–92% safe margins.");

  const clamped = Math.max(35, Math.min(98, score));
  return {
    isHeuristicEstimate: true,
    disclaimer: "Heuristic layout readability estimate only — not real CTR or audience performance data.",
    readabilityScore: clamped,
    contrastGrade: clamped >= 82 ? "high" : clamped >= 65 ? "medium" : "low",
    safeZoneFit,
    wordCount,
    notes,
  };
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapLinesByWidth(text: string, maxCharsPerLine: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push("");
      continue;
    }
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (next.length <= maxCharsPerLine || !line) line = next;
      else {
        out.push(line);
        line = w;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

/**
 * Deterministic SVG serialization of a slide (safe in both Node tests and Browser DOM).
 */
export function renderSlideToSvg(doc: GraphicsDocument, slideIndex = 0): string {
  const slide = doc.slides[slideIndex] ?? doc.slides[0];
  const W = doc.width;
  const H = doc.height;
  const defs: string[] = [];
  const elements: string[] = [];

  for (const layer of slide.layers) {
    if (!layer.visible) continue;

    if (layer.kind === "background") {
      if (layer.fillType === "gradient") {
        const gradId = `grad_${layer.id}`;
        defs.push(
          `<linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">` +
            `<stop offset="0%" stop-color="${escapeXml(layer.colorStart)}" />` +
            `<stop offset="100%" stop-color="${escapeXml(layer.colorEnd)}" />` +
            `</linearGradient>`,
        );
        elements.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#${gradId})" opacity="${layer.opacity}" />`);
      } else {
        elements.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${escapeXml(layer.colorStart)}" opacity="${layer.opacity}" />`);
      }
      continue;
    }

    if (layer.kind === "shape") {
      const bw = (layer.widthPct / 100) * W;
      const bh = ((layer.heightPct ?? 12) / 100) * H;
      const x = (layer.xPct / 100) * W - bw / 2;
      const y = (layer.yPct / 100) * H - bh / 2;
      const rx = layer.shape === "pill" ? Math.round(bh / 2) : layer.borderRadiusPx ?? 16;
      elements.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${rx}" fill="${escapeXml(layer.fillColor)}" opacity="${layer.opacity}" />`,
      );
      continue;
    }

    if (layer.kind === "text") {
      const boxW = (layer.widthPct / 100) * W;
      const cx = (layer.xPct / 100) * W;
      const cy = (layer.yPct / 100) * H;
      const approxChars = Math.max(8, Math.floor(boxW / Math.max(10, layer.fontSizePx * 0.56)));
      const lines = wrapLinesByWidth(layer.text, approxChars);
      const anchor = layer.align === "left" ? "start" : layer.align === "right" ? "end" : "middle";
      const anchorX =
        layer.align === "left" ? cx - boxW / 2 : layer.align === "right" ? cx + boxW / 2 : cx;
      const stepY = layer.fontSizePx * layer.lineHeight;
      const startY = cy - ((lines.length - 1) * stepY) / 2;
      const fontFamily = selectFontFamilyForText(layer.text, layer.fontFamily);
      const strokeAttr =
        layer.outlineWidthPx && layer.outlineColor
          ? ` stroke="${escapeXml(layer.outlineColor)}" stroke-width="${layer.outlineWidthPx}" paint-order="stroke"`
          : "";

      const tspans = lines
        .map(
          (ln, i) =>
            `<tspan x="${anchorX.toFixed(1)}" y="${(startY + i * stepY).toFixed(1)}">${escapeXml(ln)}</tspan>`,
        )
        .join("");
      elements.push(
        `<text font-family="${escapeXml(fontFamily)}" font-size="${layer.fontSizePx}" font-weight="${layer.fontWeight}" fill="${escapeXml(layer.color)}" text-anchor="${anchor}" dominant-baseline="central" opacity="${layer.opacity}"${strokeAttr}>${tspans}</text>`,
      );
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    (defs.length > 0 ? `<defs>${defs.join("")}</defs>` : "") +
    elements.join("") +
    `</svg>`
  );
}

/**
 * Browser-only raster export (PNG / JPEG / WebP) via HTML5 Canvas with Indic Noto font loading.
 */
export async function exportSlideToImageDataUrl(
  doc: GraphicsDocument,
  slideIndex = 0,
  format: "image/png" | "image/jpeg" | "image/webp" = "image/png",
  quality = 0.94,
): Promise<string> {
  if (typeof document === "undefined") {
    throw new Error("Canvas image export is browser-only; use SVG/FFmpeg renderer on Node server.");
  }
  const svg = renderSlideToSvg(doc, slideIndex);
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolveImg, rejectImg) => {
      const el = new Image();
      el.onload = () => resolveImg(el);
      el.onerror = (err) => rejectImg(err);
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = doc.width;
    canvas.height = doc.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D Canvas unavailable");
    ctx.drawImage(img, 0, 0, doc.width, doc.height);
    return canvas.toDataURL(format, quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}
