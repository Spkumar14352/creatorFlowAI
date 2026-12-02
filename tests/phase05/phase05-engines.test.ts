import test from "node:test";
import assert from "node:assert/strict";
import {
  addClip,
  computeCompositionDurationMs,
  createLocalizationVariantComposition,
  createTimelineComposition,
  createTimelineHistory,
  duplicateClip,
  moveClip,
  pushTimelineHistory,
  redoTimeline,
  removeClip,
  reorderVideoTrackClips,
  splitClipAt,
  toFlowRenderSpec,
  trimClip,
  undoTimeline,
  validateComposition,
} from "../../src/lib/production/flow-editor.ts";
import {
  buildCuesFromPlainText,
  checkAutomatedSttAvailability,
  createMultilingualSubtitleTracks,
  defaultSubtitleStyleForLanguage,
  exportAss,
  exportSrt,
  exportVtt,
  fixOverlaps,
  mergeWithNextCue,
  parseSrtOrVtt,
  splitSubtitleCue,
  validateSubtitleCues,
} from "../../src/lib/production/flow-subtitle.ts";
import {
  addSlideToCarousel,
  createCarouselDocument,
  createGraphicsHistory,
  createThumbnailDocument,
  deleteSlideFromCarousel,
  duplicateSlideInCarousel,
  evaluateHeuristicReadability,
  pushGraphicsHistory,
  redoGraphics,
  renderSlideToSvg,
  reorderSlides,
  undoGraphics,
  updateLayerInSlide,
} from "../../src/lib/production/flow-graphics.ts";
import {
  buildSyntheticWavBytes,
  LOCAL_ROYALTY_FREE_SYNTH_LIBRARY,
  VOICE_LIBRARY_CATALOG,
} from "../../src/lib/production/flow-audio-client.ts";

test("FlowEditor: non-destructive add, split, trim, duplicate, reorder, undo/redo, and Raw Master localization", () => {
  let comp = createTimelineComposition({
    projectId: "proj_p5_1",
    title: "ProdXStore Launch",
    aspectRatio: "16:9",
    resolution: "720p",
    fps: 24,
  });

  comp = addClip(comp, {
    id: "v_1",
    trackId: "v1",
    kind: "video",
    label: "Hook Scene",
    sourcePath: "scene1.png",
    sourceKind: "image",
    startMs: 0,
    durationMs: 3000,
    transitionOut: { type: "cross_dissolve", durationMs: 400 },
  });
  comp = addClip(comp, {
    id: "v_2",
    trackId: "v1",
    kind: "video",
    label: "Feature Scene",
    sourcePath: "scene2.png",
    sourceKind: "image",
    startMs: 3000,
    durationMs: 3000,
  });

  let history = createTimelineHistory(comp);
  const splitComp = splitClipAt(comp, "v_1", 1400);
  history = pushTimelineHistory(history, splitComp);
  assert.equal(history.present.clips.length, 3);
  assert.equal(computeCompositionDurationMs(history.present), 6000);

  // Undo & Redo
  history = undoTimeline(history);
  assert.equal(history.present.clips.length, 2);
  history = redoTimeline(history);
  assert.equal(history.present.clips.length, 3);

  // Trim, duplicate, move, reorder
  const trimmed = trimClip(history.present, "v_2", { durationMs: 2500 });
  const duped = duplicateClip(trimmed, "v_2");
  assert.equal(duped.clips.filter((c) => c.trackId === "v1").length, 4);

  const moved = moveClip(duped, "v_2", 1800);
  assert.equal(moved.clips.find((c) => c.id === "v_2")?.startMs, 1800);

  const reordered = reorderVideoTrackClips(moved, ["v_2", "v_1"]);
  assert.equal(reordered.clips.find((c) => c.id === "v_2")?.startMs, 0);

  const validCheck = validateComposition(reordered);
  assert.equal(validCheck.valid, true);

  // Remove clip guard
  const removed = removeClip(reordered, "v_2");
  assert.equal(removed.clips.length, reordered.clips.length - 1);

  // Derive TE / HI / EN localization variants reusing Raw Visual Master
  const rawMasterSpec = toFlowRenderSpec(comp, { rawVisualMasterOnly: true });
  assert.equal(rawMasterSpec.isRawVisualMaster, true);
  assert.equal(rawMasterSpec.audioClips.length, 0);

  const teVariant = createLocalizationVariantComposition(comp, {
    language: "te",
    voiceoverClip: { label: "TE VO", sourcePath: "te.wav", durationMs: 5500 },
    musicClip: { label: "BGM", sourcePath: "bgm.wav", durationMs: 6000, duckUnderSpeech: true },
    brandTextOverlay: "క్రియేటర్‌ఫ్లో AI (తెలుగు)",
  });
  const teSpec = toFlowRenderSpec(teVariant);
  assert.equal(teSpec.scenes.length, 2);
  assert.equal(teSpec.audioClips.length, 2);
  assert.equal(teSpec.overlays[0]?.text, "క్రియేటర్‌ఫ్లో AI (తెలుగు)");
});

test("FlowSubtitle: SRT/VTT/ASS Unicode EN/TE/HI fidelity, overlap fix, split/merge, honest STT boundary", () => {
  const sample = `1
00:00:00,000 --> 00:00:02,500
తెలుగులో ఆటో వీడియో సబ్‌టైటిల్స్

2
00:00:02,200 --> 00:00:05,000
हिन्दी सबटाइटल्स बिना त्रुटि के`;

  const parsed = parseSrtOrVtt(sample);
  assert.equal(parsed.length, 2);
  const check = validateSubtitleCues(parsed);
  assert.equal(check.valid, false);
  assert.ok(check.issues.some((i) => i.code === "overlap"));

  const fixed = fixOverlaps(parsed);
  assert.equal(validateSubtitleCues(fixed).valid, true);

  const split = splitSubtitleCue(fixed, fixed[0].id);
  assert.equal(split.length, 3);
  const merged = mergeWithNextCue(split, split[0].id);
  assert.equal(merged.length, 2);

  const srtOut = exportSrt(fixed);
  const vttOut = exportVtt(fixed);
  const assOut = exportAss(fixed, defaultSubtitleStyleForLanguage("te"));
  assert.ok(srtOut.includes("తెలుగులో ఆటో వీడియో సబ్‌టైటిల్స్"));
  assert.ok(vttOut.startsWith("WEBVTT"));
  assert.ok(assOut.includes("Noto Sans Telugu"));
  assert.ok(assOut.includes("हिन्दी सबटाइटल्स"));

  const multi = createMultilingualSubtitleTracks({
    projectId: "proj_sub_1",
    sourceLanguage: "te",
    teText: "మొదటి వాక్యం.\nరెండవ వాక్యం.",
    hiText: "पहला वाक्य।\nदूसरा वाक्य।",
    enText: "First cue.\nSecond cue.",
    durationMs: 6000,
  });
  assert.equal(multi.tracks.te?.length, 2);
  assert.equal(multi.tracks.hi?.length, 2);
  assert.equal(multi.tracks.en?.length, 2);

  const plainCues = buildCuesFromPlainText("Line one. Line two.", 4000);
  assert.equal(plainCues[0].words, undefined);

  const stt = checkAutomatedSttAvailability(false);
  assert.equal(stt.available, false);
  assert.equal(stt.supportsWordTimings, false);
});

test("FlowThumbnail + FlowCarousel: shared graphics layers, undo/redo, EN/TE/HI SVG, heuristic disclaimer", () => {
  const thumb = createThumbnailDocument({
    title: "Thumbnail TE",
    headline: "ఒకే వీడియోలో 3 భాషలు!",
    subheadline: "CreatorFlowAI V2 Studio",
    language: "te",
  });
  assert.equal(thumb.width, 1280);
  assert.equal(thumb.height, 720);

  let gfxHistory = createGraphicsHistory(thumb);
  gfxHistory = pushGraphicsHistory(
    gfxHistory,
    updateLayerInSlide(thumb, 0, "txt_headline", { text: "UPDATED HEADLINE" }),
  );
  assert.equal(
    (gfxHistory.present.slides[0].layers.find((l) => l.id === "txt_headline") as { text: string }).text,
    "UPDATED HEADLINE",
  );
  gfxHistory = undoGraphics(gfxHistory);
  assert.equal(
    (gfxHistory.present.slides[0].layers.find((l) => l.id === "txt_headline") as { text: string }).text,
    "ఒకే వీడియోలో 3 భాషలు!",
  );
  gfxHistory = redoGraphics(gfxHistory);

  const svg = renderSlideToSvg(thumb, 0);
  assert.ok(svg.includes('width="1280" height="720"'));
  assert.ok(svg.includes("Noto Sans Telugu"));
  assert.ok(svg.includes("ఒకే వీడియోలో 3 భాషలు!"));

  const heuristic = evaluateHeuristicReadability(thumb, 0);
  assert.equal(heuristic.isHeuristicEstimate, true);
  assert.ok(heuristic.disclaimer.toLowerCase().includes("not real ctr"));

  let carousel = createCarouselDocument({
    title: "Carousel Deck",
    language: "hi",
    slidesCopy: [
      { headline: "पहली स्लाइड", body: "हिन्दी टेक्स्ट उदाहरण" },
      { headline: "दूसरी स्लाइड", body: "दूसरा विवरण" },
    ],
  });
  assert.equal(carousel.slides.length, 2);
  carousel = addSlideToCarousel(carousel);
  carousel = duplicateSlideInCarousel(carousel, 0);
  assert.equal(carousel.slides.length, 4);
  carousel = reorderSlides(carousel, 0, 2);
  assert.equal(carousel.activeSlideIndex, 2);
  carousel = deleteSlideFromCarousel(carousel, 1);
  assert.equal(carousel.slides.length, 3);
});

test("FlowAudio client helpers: EN/TE/HI voices, licensed stems, pure PCM WAV generation", () => {
  assert.ok(VOICE_LIBRARY_CATALOG.some((v) => v.language === "te"));
  assert.ok(VOICE_LIBRARY_CATALOG.some((v) => v.language === "hi"));
  assert.ok(VOICE_LIBRARY_CATALOG.some((v) => v.language === "en"));
  assert.ok(LOCAL_ROYALTY_FREE_SYNTH_LIBRARY.every((s) => s.licenseNotice.toLowerCase().includes("royalty-free")));

  const wav = buildSyntheticWavBytes({ frequenciesHz: [440], durationSec: 1 });
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), "RIFF");
  assert.equal(String.fromCharCode(...wav.slice(8, 12)), "WAVE");
  assert.ok(wav.byteLength > 44);
});
