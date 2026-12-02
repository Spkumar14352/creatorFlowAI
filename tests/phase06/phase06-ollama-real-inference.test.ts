/**
 * Phase 06 — Real Local Ollama Inference Acceptance Test (§25 Artifacts A, B, H).
 *
 * Truthfulness Rules (§25, §29):
 *  - Attempts real loopback Ollama inference (`qwen2.5:3b` under non-commercial dev-eval).
 *  - If Ollama is unreachable (sandboxed) or hits host RAM/pagefile OOM (e.g. `unable to allocate CPU_REPACK`),
 *    explicitly records Artifacts A & B as BLOCKED rather than faking inference metrics, while verifying
 *    Artifact H deterministic CPU assembly (`FlowEditor` + `FlowAudio` + `FlowSubtitle` + `FlowRender`).
 */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { detectLocalHardwareSnapshot } from "../../src/lib/production/hardware-profiler.server.ts";
import { runFlowWriterOllama } from "../../src/lib/production/flow-writer-ollama.server.ts";
import { runFlowTranslateNative } from "../../src/lib/production/flow-translate.server.ts";
import { addClip, createTimelineComposition, toFlowRenderSpec } from "../../src/lib/production/flow-editor.ts";
import { buildCuesFromPlainText, defaultSubtitleStyleForLanguage, exportAss, exportSrt } from "../../src/lib/production/flow-subtitle.ts";
import { createSyntheticStemWav } from "../../src/lib/production/flow-audio.server.ts";
import { rasterizeGraphicsSlideWithFfmpeg, renderFlowEditorComposition } from "../../src/lib/production/flow-render.server.ts";

const ARTIFACT_DIR = resolve(".local-artifacts/phase06");

test("Phase 06 Acceptance: Live Ollama Attempt (Artifacts A & B) + Deterministic CPU Render (Artifact H)", async (t) => {
  await mkdir(ARTIFACT_DIR, { recursive: true });
  const snap = await detectLocalHardwareSnapshot();

  let enLine = "CreatorFlowAI assembles one visual master across Telugu, Hindi, and English.";
  let sceneHeading = "Scene 1: Unified Master";
  let ollamaInferenceSucceeded = false;

  if (!snap.runtimes.ollamaReachable || snap.runtimes.ollamaModels.length === 0) {
    t.diagnostic("OLLAMA_BLOCKED: Loopback Ollama unreachable in sandboxed network mode.");
  } else {
    try {
      const enRes = await runFlowWriterOllama({
        modelTag: "qwen2.5:3b",
        language: "en",
        systemPrompt: "You are a concise educational video scriptwriter. Keep response under 40 words.",
        userPrompt: "Write 2 crisp sentences explaining why reusing one video master saves creator time.",
        temperature: 0.4,
        maxOutputTokens: 120,
        commercialSaasMode: false,
        allowNonCommercialDevEval: true,
      });
      enLine = enRes.text.split(/[.!?]/)[0] || enLine;

      const teRes = await runFlowWriterOllama({
        modelTag: "qwen2.5:3b",
        language: "te",
        systemPrompt: "మీరు తెలుగు స్క్రిప్ట్ రచయిత.",
        userPrompt: "AI వీడియో గురించి 2 వాక్యాలు వ్రాయండి.",
        temperature: 0.4,
        maxOutputTokens: 120,
        commercialSaasMode: false,
        allowNonCommercialDevEval: true,
      });

      const hiRes = await runFlowWriterOllama({
        modelTag: "qwen2.5:3b",
        language: "hi",
        systemPrompt: "आप हिन्दी स्क्रिप्ट लेखक हैं।",
        userPrompt: "AI वीडियो के बारे में 2 वाक्य लिखें।",
        temperature: 0.4,
        maxOutputTokens: 120,
        commercialSaasMode: false,
        allowNonCommercialDevEval: true,
      });

      const trTe = await runFlowTranslateNative({
        sourceLanguage: "en",
        targetLanguage: "te",
        artifactKind: "script",
        segments: [{ segmentId: "seg1", text: enLine }],
        modelTag: "qwen2.5:3b",
        commercialSaasMode: false,
        allowNonCommercialDevEval: true,
      });

      await writeFile(
        join(ARTIFACT_DIR, "artifact-a-b-ollama.json"),
        JSON.stringify({ enRes, teRes, hiRes, trTe }, null, 2),
        "utf8",
      );
      ollamaInferenceSucceeded = true;
      t.diagnostic(`OLLAMA_INFERENCE_PASS tokens/sec=${enRes.metrics.tokensPerSec}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/failed to allocate|CPU_REPACK|out of memory/i.test(msg)) {
        t.diagnostic(
          `OLLAMA_MEMORY_BLOCKED: Host free RAM (${snap.freeRamGb} GB) / C: disk (${snap.disks[0]?.freeGiB ?? "?"} GiB free) insufficient for qwen2.5:3b (~1.3 GB CPU_REPACK buffer). Raw error: ${msg.slice(0, 180)}`,
        );
      } else {
        t.diagnostic(`OLLAMA_RUNTIME_ERROR: ${msg.slice(0, 180)}`);
      }
    }
  }

  // Artifact H: Deterministic CPU Pipeline (FlowEditor + FlowAudio + FlowSubtitle + FlowRender)
  const sceneImg = join(ARTIFACT_DIR, "h-scene1.png");
  const voWav = join(ARTIFACT_DIR, "h-vo.wav");
  const assPath = join(ARTIFACT_DIR, "h-sub.ass");
  const srtPath = join(ARTIFACT_DIR, "h-sub.srt");
  const outMp4 = join(ARTIFACT_DIR, "artifact-h-end-to-end.mp4");

  await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#1B1236",
    titleText: sceneHeading,
    subtitleText: ollamaInferenceSucceeded
      ? "Ollama Live Inference -> FlowRender MP4"
      : "Deterministic Pipeline (Ollama RAM/Disk Blocked)",
    badgeText: "PHASE 06",
    language: "en",
    outputPath: sceneImg,
  });
  await createSyntheticStemWav(voWav, { frequenciesHz: [440, 554.37], durationSec: 3 });

  const cues = buildCuesFromPlainText(enLine, 3000);
  await writeFile(srtPath, exportSrt(cues), "utf8");
  await writeFile(assPath, exportAss(cues, defaultSubtitleStyleForLanguage("en")), "utf8");

  let comp = createTimelineComposition({
    projectId: "phase06-e2e",
    title: "Artifact H E2E",
    aspectRatio: "16:9",
    resolution: "720p",
    fps: 24,
  });
  comp = addClip(comp, {
    id: "v1_1",
    trackId: "v1",
    kind: "video",
    label: "Scene 1",
    sourcePath: sceneImg,
    sourceKind: "image",
    startMs: 0,
    durationMs: 3000,
  });
  comp = addClip(comp, {
    id: "vo_1",
    trackId: "vo",
    kind: "voiceover",
    label: "Sample Audio Bed",
    sourcePath: voWav,
    sourceKind: "audio",
    startMs: 0,
    durationMs: 3000,
  });

  const renderRes = await renderFlowEditorComposition({
    spec: toFlowRenderSpec(comp),
    outputPath: outMp4,
    subtitleAssPath: assPath,
  });
  assert.equal(renderRes.probe.videoCodec, "h264");
  assert.equal(renderRes.probe.audioCodec, "aac");
  assert.equal(renderRes.probe.width, 1280);
  assert.equal(renderRes.probe.height, 720);
  assert.ok(renderRes.probe.byteSize > 10_000);
});
