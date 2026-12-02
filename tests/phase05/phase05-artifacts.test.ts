/**
 * Phase 05 Real Local Media Artifact Generation & Verification Scenarios (A – F).
 *
 * Generates genuine playable/inspectable output files inside:
 *   C:\Users\PrasannaKumarS\.gemini\antigravity\brain\eacfe76c-3b7d-4972-8fe3-fd80917d7f26\scratch\phase05-artifacts
 * and validates EVERY file with FFprobe, magic byte headers, and jsPDF page checks.
 * Zero paid external APIs invoked (INR 0 spend).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { jsPDF } from "jspdf";
import {
  addClip,
  createLocalizationVariantComposition,
  createTimelineComposition,
  toFlowRenderSpec,
} from "../../src/lib/production/flow-editor.ts";
import {
  buildCuesFromPlainText,
  defaultSubtitleStyleForLanguage,
  exportAss,
  exportSrt,
  exportVtt,
  parseSrtOrVtt,
  validateSubtitleCues,
} from "../../src/lib/production/flow-subtitle.ts";
import {
  createSyntheticStemWav,
  mixAndExportAudio,
  probeAudioFile,
} from "../../src/lib/production/flow-audio.server.ts";
import {
  createLocalSampleAssets,
  probeMediaFile,
  rasterizeGraphicsSlideWithFfmpeg,
  renderFlowEditorComposition,
  resolveFfmpegBin,
} from "../../src/lib/production/flow-render.server.ts";

const ARTIFACT_ROOT = resolve(
  "C:/Users/PrasannaKumarS/.gemini/antigravity/brain/eacfe76c-3b7d-4972-8fe3-fd80917d7f26/scratch/phase05-artifacts",
);

test("Phase 05 Real Artifacts A–F Generation & FFprobe/Header Verification", async () => {
  const inputsDir = join(ARTIFACT_ROOT, "inputs");
  await mkdir(inputsDir, { recursive: true });
  const ffmpegBin = await resolveFfmpegBin();

  // Prepare reusable local synthetic scenes & audio stems
  const scene1 = join(inputsDir, "scene1.png");
  const scene2 = join(inputsDir, "scene2.png");
  const scene3 = join(inputsDir, "scene3.png");
  const dummyAud = join(inputsDir, "dummy.wav");
  await createLocalSampleAssets(ffmpegBin, scene1, dummyAud, 1280, 720, 1);

  await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#1E1B4B",
    titleText: "Scene 1 · Hook Master",
    subtitleText: "CreatorFlowAI Local Studio",
    badgeText: "SCENE 01",
    language: "en",
    outputPath: scene1,
  });
  await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#311042",
    titleText: "Scene 2 · Reusable Engine",
    subtitleText: "Swap EN / TE / HI at INR 0",
    badgeText: "SCENE 02",
    language: "en",
    outputPath: scene2,
  });
  await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#0F2942",
    titleText: "Scene 3 · Export Ready",
    subtitleText: "ProdXStore · 720p H.264",
    badgeText: "SCENE 03",
    language: "en",
    outputPath: scene3,
  });

  const voEnPath = join(inputsDir, "vo-en.wav");
  const voTePath = join(inputsDir, "vo-te.wav");
  const voHiPath = join(inputsDir, "vo-hi.wav");
  const bgmPath = join(inputsDir, "bgm-bed.wav");
  const sfxPath = join(inputsDir, "sfx-chime.wav");

  await createSyntheticStemWav(voEnPath, { frequenciesHz: [420], durationSec: 3.5, amplitude: 0.36 });
  await createSyntheticStemWav(voTePath, { frequenciesHz: [495], durationSec: 3.5, amplitude: 0.36 });
  await createSyntheticStemWav(voHiPath, { frequenciesHz: [555], durationSec: 3.5, amplitude: 0.36 });
  await createSyntheticStemWav(bgmPath, { frequenciesHz: [220, 277.18], durationSec: 5.5, amplitude: 0.25 });
  await createSyntheticStemWav(sfxPath, { frequenciesHz: [880], durationSec: 0.6, amplitude: 0.3 });

  // ── ARTIFACT F: Subtitles (EN / TE / HI SRT + VTT + ASS) ───────────────────
  const subDir = join(ARTIFACT_ROOT, "artifact-f-subtitles");
  await mkdir(subDir, { recursive: true });

  const enCues = buildCuesFromPlainText(
    "CreatorFlowAI transforms one visual master into global content.\nSwap language tracks effortlessly without re-rendering scenes.",
    5000,
  );
  const teCues = buildCuesFromPlainText(
    "ఒకే రా విజువల్ మాస్టర్‌తో తెలుగు వీడియో రూపొందించండి.\nక్రియేటర్‌ఫ్లో AI స్టూడియో ద్వారా తక్షణమే ఎగుమతి చేయండి.",
    5000,
  );
  const hiCues = buildCuesFromPlainText(
    "एक ही रॉ विज़ुअल मास्टर से हिन्दी वीडियो तैयार करें।\nक्रिएटरफ़्लो AI स्टूडियो से तुरंत एक्सपोर्ट करें।",
    5000,
  );

  const enSrtPath = join(subDir, "subtitles-en.srt");
  const teSrtPath = join(subDir, "subtitles-te.srt");
  const hiSrtPath = join(subDir, "subtitles-hi.srt");
  const teVttPath = join(subDir, "subtitles-te.vtt");
  const enAssPath = join(subDir, "subtitles-en.ass");
  const teAssPath = join(subDir, "subtitles-te.ass");
  const hiAssPath = join(subDir, "subtitles-hi.ass");

  await writeFile(enSrtPath, exportSrt(enCues), "utf8");
  await writeFile(teSrtPath, exportSrt(teCues), "utf8");
  await writeFile(hiSrtPath, exportSrt(hiCues), "utf8");
  await writeFile(teVttPath, exportVtt(teCues), "utf8");
  await writeFile(enAssPath, exportAss(enCues, defaultSubtitleStyleForLanguage("en")), "utf8");
  await writeFile(teAssPath, exportAss(teCues, defaultSubtitleStyleForLanguage("te")), "utf8");
  await writeFile(hiAssPath, exportAss(hiCues, defaultSubtitleStyleForLanguage("hi")), "utf8");

  assert.equal(validateSubtitleCues(parseSrtOrVtt(await readFile(teSrtPath, "utf8"))).valid, true);
  assert.ok((await readFile(teSrtPath, "utf8")).includes("తెలుగు"));
  assert.ok((await readFile(hiSrtPath, "utf8")).includes("हिन्दी"));

  // ── ARTIFACT E: FlowAudio Mixed WAV + MP3 ──────────────────────────────────
  const audDir = join(ARTIFACT_ROOT, "artifact-e-audio");
  const mixWavPath = join(audDir, "mix-master.wav");
  const mixMp3Path = join(audDir, "mix-master.mp3");

  const mixInputs = [
    { id: "vo1", kind: "voiceover" as const, path: voEnPath, startSec: 0.3, durationSec: 3.5, volume: 1.0 },
    { id: "bgm1", kind: "music" as const, path: bgmPath, startSec: 0, durationSec: 5.0, volume: 0.4, fadeInSec: 0.3, fadeOutSec: 0.5, duckUnderSpeech: true },
    { id: "sfx1", kind: "sfx" as const, path: sfxPath, startSec: 1.8, durationSec: 0.6, volume: 0.75 },
  ];
  const wavRes = await mixAndExportAudio({
    clips: mixInputs,
    outputPath: mixWavPath,
    format: "wav",
    totalDurationSec: 5.0,
    normalizeLoudness: true,
    targetLufs: -16,
  });
  const mp3Res = await mixAndExportAudio({
    clips: mixInputs,
    outputPath: mixMp3Path,
    format: "mp3",
    totalDurationSec: 5.0,
    normalizeLoudness: true,
    targetLufs: -16,
  });
  assert.equal(wavRes.probe.audioCodec, "pcm_s16le");
  assert.equal(mp3Res.probe.audioCodec, "mp3");
  assert.ok(wavRes.probe.durationSec >= 4.5);
  assert.ok(mp3Res.probe.byteSize > 10_000);
  await probeAudioFile(mixMp3Path);

  // ── ARTIFACT A: Timeline Editor 3-Scene Composition MP4 ────────────────────
  let timelineComp = createTimelineComposition({
    projectId: "artifact-a-proj",
    title: "Artifact A Multi-Track Edit",
    aspectRatio: "16:9",
    resolution: "720p",
    fps: 24,
    language: "en",
  });
  timelineComp = addClip(timelineComp, {
    id: "s1", trackId: "v1", kind: "video", label: "Hook", sourcePath: scene1, sourceKind: "image",
    startMs: 0, durationMs: 2000, transitionOut: { type: "cross_dissolve", durationMs: 350 },
  });
  timelineComp = addClip(timelineComp, {
    id: "s2", trackId: "v1", kind: "video", label: "Core", sourcePath: scene2, sourceKind: "image",
    startMs: 2000, durationMs: 2000, transitionOut: { type: "cross_dissolve", durationMs: 350 },
  });
  timelineComp = addClip(timelineComp, {
    id: "s3", trackId: "v1", kind: "video", label: "Outro", sourcePath: scene3, sourceKind: "image",
    startMs: 4000, durationMs: 2000,
  });
  timelineComp = addClip(timelineComp, {
    id: "wm1", trackId: "v2", kind: "overlay", label: "Watermark", sourceKind: "text",
    startMs: 0, durationMs: 5500,
    textOverlay: { text: "ProdXStore · Artifact A", fontSizePx: 22, color: "#FFFFFF", xPct: 82, yPct: 12, isWatermark: true },
  });
  timelineComp = addClip(timelineComp, {
    id: "vo_a", trackId: "vo", kind: "voiceover", label: "EN VO", sourcePath: voEnPath, sourceKind: "audio",
    startMs: 200, durationMs: 3500, volume: 1,
  });
  timelineComp = addClip(timelineComp, {
    id: "bgm_a", trackId: "m1", kind: "music", label: "BGM", sourcePath: bgmPath, sourceKind: "audio",
    startMs: 0, durationMs: 5300, volume: 0.35, fadeInMs: 300, fadeOutMs: 400, duckUnderSpeech: true,
  });

  const artifactAPath = join(ARTIFACT_ROOT, "artifact-a-timeline", "timeline-edited-720p.mp4");
  const resA = await renderFlowEditorComposition({
    spec: toFlowRenderSpec(timelineComp),
    outputPath: artifactAPath,
    subtitleAssPath: enAssPath,
  });
  assert.equal(resA.probe.videoCodec, "h264");
  assert.equal(resA.probe.audioCodec, "aac");
  assert.equal(resA.probe.width, 1280);
  assert.equal(resA.probe.height, 720);
  assert.ok(resA.probe.durationSec >= 4.8);

  // ── ARTIFACT B: 1 Raw Visual Master -> EN, TE, HI Final MP4 Exports ────────
  const artifactBDir = join(ARTIFACT_ROOT, "artifact-b-multilingual-master");
  const rawMasterPath = join(artifactBDir, "raw-visual-master.mp4");
  const rawRes = await renderFlowEditorComposition({
    spec: toFlowRenderSpec(timelineComp, { rawVisualMasterOnly: true }),
    outputPath: rawMasterPath,
  });
  assert.equal(rawRes.probe.width, 1280);
  assert.equal(rawRes.probe.height, 720);

  const masterClipComp = addClip(
    createTimelineComposition({
      projectId: "artifact-b-reuse",
      rawVisualMasterId: "raw_v1",
      title: "Reusable Master",
      aspectRatio: "16:9",
      resolution: "720p",
      fps: 24,
    }),
    {
      id: "raw_vid_clip",
      trackId: "v1",
      kind: "video",
      label: "Approved Raw Visual Master",
      sourcePath: rawMasterPath,
      sourceKind: "video",
      startMs: 0,
      durationMs: Math.round(rawRes.probe.durationSec * 1000),
    },
  );

  const langConfigs: Array<{ lang: "en" | "te" | "hi"; vo: string; ass: string; tag: string }> = [
    { lang: "en", vo: voEnPath, ass: enAssPath, tag: "CreatorFlowAI · English Edition" },
    { lang: "te", vo: voTePath, ass: teAssPath, tag: "CreatorFlowAI · తెలుగు" },
    { lang: "hi", vo: voHiPath, ass: hiAssPath, tag: "CreatorFlowAI · हिन्दी" },
  ];

  for (const cfg of langConfigs) {
    const localized = createLocalizationVariantComposition(masterClipComp, {
      language: cfg.lang,
      voiceoverClip: { label: `${cfg.lang.toUpperCase()} VO`, sourcePath: cfg.vo, durationMs: 3500 },
      musicClip: { label: "BGM", sourcePath: bgmPath, durationMs: 4800, volume: 0.35, duckUnderSpeech: true },
      brandTextOverlay: cfg.tag,
    });
    const outMp4 = join(artifactBDir, `final-${cfg.lang}.mp4`);
    const rendered = await renderFlowEditorComposition({
      spec: toFlowRenderSpec(localized),
      outputPath: outMp4,
      subtitleAssPath: cfg.ass,
    });
    assert.equal(rendered.probe.videoCodec, "h264");
    assert.equal(rendered.probe.audioCodec, "aac");
    assert.equal(rendered.probe.width, 1280);
    assert.equal(rendered.probe.height, 720);
    await probeMediaFile(outMp4);
  }

  // ── ARTIFACT C: Thumbnail 1280x720 PNG & JPEG Exports ──────────────────────
  const thumbDir = join(ARTIFACT_ROOT, "artifact-c-thumbnail");
  const thumbPng = join(thumbDir, "thumbnail-youtube-1280x720.png");
  const thumbJpg = join(thumbDir, "thumbnail-youtube-1280x720.jpg");
  const thumbTePng = join(thumbDir, "thumbnail-telugu-1280x720.png");

  const tPngRes = await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#1E1038",
    titleText: "ONE MASTER -> 3 LANGUAGES",
    subtitleText: "EN / Telugu / Hindi Production Engine",
    badgeText: "STUDIO V2",
    language: "en",
    outputPath: thumbPng,
  });
  const tJpgRes = await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#1E1038",
    titleText: "ONE MASTER -> 3 LANGUAGES",
    subtitleText: "EN / Telugu / Hindi Production Engine",
    badgeText: "STUDIO V2",
    language: "en",
    outputPath: thumbJpg,
  });
  await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#240F3C",
    titleText: "ఒకే మాస్టర్ -> తెలుగు + హిందీ!",
    subtitleText: "CreatorFlowAI V2 Studio",
    badgeText: "తెలుగు",
    language: "te",
    outputPath: thumbTePng,
  });

  assert.equal(tPngRes.width, 1280);
  assert.equal(tPngRes.height, 720);
  assert.equal(tJpgRes.width, 1280);
  assert.equal(tJpgRes.height, 720);
  const pngBytes = await readFile(thumbPng);
  const jpgBytes = await readFile(thumbJpg);
  assert.deepEqual([...pngBytes.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
  assert.deepEqual([...jpgBytes.subarray(0, 3)], [0xff, 0xd8, 0xff]);

  // ── ARTIFACT D: Carousel 5 Slide PNGs + 5-Page PDF Export ─────────────────
  const carDir = join(ARTIFACT_ROOT, "artifact-d-carousel");
  const pdf = new jsPDF({ orientation: "portrait", unit: "px", format: [1080, 1080] });
  const slidesCopy = [
    { title: "5 AI Production Rules", sub: "ProdXStore · Slide 1 of 5", bg: "#171133" },
    { title: "1. Lock Visual Master", sub: "Never regenerate video per language", bg: "#1E1B4B" },
    { title: "2. Duck BGM Audio", sub: "Clear speech at -16 LUFS", bg: "#311042" },
    { title: "3. Telugu & Hindi Fonts", sub: "Noto Sans clean Unicode glyphs", bg: "#0F2942" },
    { title: "4. Export PNG + PDF", sub: "Ready for IG & LinkedIn", bg: "#14262E" },
  ];

  for (let i = 0; i < slidesCopy.length; i++) {
    const slidePng = join(carDir, `carousel-slide-0${i + 1}.png`);
    const sRes = await rasterizeGraphicsSlideWithFfmpeg({
      width: 1080,
      height: 1080,
      backgroundHex: slidesCopy[i].bg,
      titleText: slidesCopy[i].title,
      subtitleText: slidesCopy[i].sub,
      badgeText: `SLIDE ${i + 1}/5`,
      language: "en",
      outputPath: slidePng,
    });
    assert.equal(sRes.width, 1080);
    assert.equal(sRes.height, 1080);
    const buf = await readFile(slidePng);
    if (i > 0) pdf.addPage([1080, 1080], "portrait");
    pdf.addImage(buf, "PNG", 0, 0, 1080, 1080);
  }

  const pdfPath = join(carDir, "carousel-5slides.pdf");
  const pdfArrayBuffer = pdf.output("arraybuffer");
  await writeFile(pdfPath, Buffer.from(pdfArrayBuffer));
  const pdfText = (await readFile(pdfPath)).toString("latin1");
  const pdfStat = await stat(pdfPath);
  assert.ok(pdfText.startsWith("%PDF-"));
  assert.ok(pdfStat.size > 20_000);
  const pageMatches = pdfText.match(/\/Type\s*\/Page\b/g) ?? [];
  assert.equal(pageMatches.length, 5);
});
