import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { runThreeSceneStoryboardPoc } from "../../src/lib/production/flow-render-storyboard.server.ts";

test("Scenario D (Phase 04 §17 PoC): 3-scene script/storyboard + sample images + reusable visual master -> validated MP4", async () => {
  const outDir = "C:/Users/PrasannaKumarS/.gemini/antigravity/brain/eacfe76c-3b7d-4972-8fe3-fd80917d7f26/scratch/phase04-poc";
  mkdirSync(outDir, { recursive: true });

  const result = await runThreeSceneStoryboardPoc(outDir);

  assert.equal(result.sceneCount, 3);
  assert.equal(result.sampleImages.length, 3);
  assert.equal(existsSync(result.audioPath), true);
  assert.equal(existsSync(result.visualMasterPath), true);
  assert.equal(existsSync(result.finalMp4Path), true);
  assert.equal(result.assetValidationPassed, true);

  // Reusable video-only master check
  assert.equal(result.visualMasterProbe.videoCodec, "h264");
  assert.equal(result.visualMasterProbe.audioCodec, null);

  // Final muxed 3-scene MP4 validation via FFprobe
  assert.equal(result.finalMp4Probe.videoCodec, "h264");
  assert.equal(result.finalMp4Probe.audioCodec, "aac");
  assert.equal(result.finalMp4Probe.width, 640);
  assert.equal(result.finalMp4Probe.height, 360);
  assert.ok(result.finalMp4Probe.durationSec >= 2.5 && result.finalMp4Probe.durationSec <= 3.5);
  assert.ok(result.finalMp4Probe.byteSize > 2000);

  console.log("PHASE04_THREE_SCENE_POC_VERIFIED", {
    finalMp4Path: join(outDir, "three-scene-story.mp4"),
    visualMasterBytes: result.visualMasterProbe.byteSize,
    finalBytes: result.finalMp4Probe.byteSize,
    durationSec: result.finalMp4Probe.durationSec,
    resolution: `${result.finalMp4Probe.width}x${result.finalMp4Probe.height}`,
    codecs: `${result.finalMp4Probe.videoCodec}/${result.finalMp4Probe.audioCodec}`,
  });
});
