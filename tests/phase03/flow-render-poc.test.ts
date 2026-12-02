import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  FlowRenderEngineAdapter,
  createLocalSampleAssets,
  probeMediaFile,
  resolveFfmpegBin,
} from "../../src/lib/production/flow-render.server.ts";

test("FlowRender Local FFmpeg/FFprobe Proof of Concept: renders and validates real H.264/AAC MP4", async () => {
  const workDir = await mkdtemp(join(tmpdir(), "cf-flowrender-poc-"));
  const imagePath = join(workDir, "sample.png");
  const audioPath = join(workDir, "sample.wav");
  const outputPath = join(workDir, "poc-output.mp4");

  try {
    const ffmpegBin = await resolveFfmpegBin();
    await createLocalSampleAssets(ffmpegBin, imagePath, audioPath, 640, 360, 2);
    assert.equal(existsSync(imagePath), true);
    assert.equal(existsSync(audioPath), true);

    const adapter = new FlowRenderEngineAdapter();
    const quote = adapter.estimateCost({
      kind: "render",
      width: 640,
      height: 360,
      durationSec: 2,
      inputs: [
        { type: "image", path: imagePath },
        { type: "audio", path: audioPath },
      ],
      outputPath,
    });
    assert.equal(quote.pricingKnown, true);

    const submission = await adapter.submitJob(
      {
        kind: "render",
        projectId: "poc-local",
        width: 640,
        height: 360,
        fps: 24,
        durationSec: 2,
        inputs: [
          { type: "image", path: imagePath },
          { type: "audio", path: audioPath },
        ],
        outputPath,
      },
      { idempotencyKey: `poc_${Date.now()}` },
    );

    assert.equal(submission.status, "completed");
    assert.equal(existsSync(outputPath), true);

    const fileStat = await stat(outputPath);
    assert.ok(fileStat.size > 1000, `Expected real MP4 > 1000 bytes, got ${fileStat.size}`);

    const probe = await probeMediaFile(outputPath);
    assert.equal(probe.videoCodec, "h264");
    assert.equal(probe.audioCodec, "aac");
    assert.equal(probe.width, 640);
    assert.equal(probe.height, 360);
    assert.ok(probe.durationSec >= 1.5 && probe.durationSec <= 2.5);

    const output = await adapter.getJobOutput(submission.jobId);
    assert.equal(output.isMock, false);
    assert.equal(output.mimeType, "video/mp4");

    console.log("FLOWRENDER_POC_VERIFIED", {
      outputPath,
      byteSize: fileStat.size,
      videoCodec: probe.videoCodec,
      audioCodec: probe.audioCodec,
      resolution: `${probe.width}x${probe.height}`,
      durationSec: probe.durationSec,
    });
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
  }
});
