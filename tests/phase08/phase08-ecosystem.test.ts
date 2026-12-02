import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { createExportManager, validateExportCandidate } from "../../src/lib/production/export-center.ts";
import {
  createFlowPublishEngine,
  SOCIAL_PLATFORM_CAPABILITY_MATRIX,
} from "../../src/lib/production/flow-publish.ts";
import {
  buildAnalyticsSnapshot,
  computeSafeDeltaPercent,
} from "../../src/lib/production/analytics-engine.ts";
import { createCommentAutomationEngine } from "../../src/lib/production/comment-automation.ts";
import { convertLocalSlotToUtcIso } from "../../src/lib/production/content-series-engine.ts";
import {
  rasterizeGraphicsSlideWithFfmpeg,
  renderFlowEditorComposition,
} from "../../src/lib/production/flow-render.server.ts";
import { createSyntheticStemWav } from "../../src/lib/production/flow-audio.server.ts";
import { addClip, createTimelineComposition, toFlowRenderSpec } from "../../src/lib/production/flow-editor.ts";
import { buildCuesFromPlainText, defaultSubtitleStyleForLanguage, exportAss } from "../../src/lib/production/flow-subtitle.ts";
import { FEATURES } from "../../src/lib/plan-access.ts";
import { isHiddenPath } from "../../src/lib/hidden-features.ts";

test("Scenario A: Real FFmpeg MP4 export -> FFprobe verification -> Export Center registration & auth check", async () => {
  const outDir = path.resolve(".local-artifacts/phase08");
  fs.mkdirSync(outDir, { recursive: true });
  const imgPath = path.join(outDir, "ep01-scene.png");
  const wavPath = path.join(outDir, "ep01-audio.wav");
  const assPath = path.join(outDir, "ep01-sub-te.ass");
  const mp4Path = path.join(outDir, "phase08-ep01-export.mp4");

  await rasterizeGraphicsSlideWithFfmpeg({
    width: 1280,
    height: 720,
    backgroundHex: "#1A1230",
    titleText: "CreatorFlowAI Phase 08",
    subtitleText: "Export, Approval & FlowPublish",
    badgeText: "PHASE 08",
    language: "en",
    outputPath: imgPath,
  });
  await createSyntheticStemWav(wavPath, { frequenciesHz: [440, 554.37], durationSec: 2 });
  const cues = buildCuesFromPlainText("CreatorFlowAI Phase 08 Verified Export.", 2000);
  fs.writeFileSync(assPath, exportAss(cues, defaultSubtitleStyleForLanguage("en")), "utf8");

  let comp = createTimelineComposition({
    projectId: "proj_08",
    title: "Phase 08 Export",
    aspectRatio: "16:9",
    resolution: "720p",
    fps: 24,
  });
  comp = addClip(comp, {
    id: "v1_08",
    trackId: "v1",
    kind: "video",
    label: "Scene 1",
    sourcePath: imgPath,
    sourceKind: "image",
    startMs: 0,
    durationMs: 2000,
  });
  comp = addClip(comp, {
    id: "vo_08",
    trackId: "vo",
    kind: "voiceover",
    label: "Audio",
    sourcePath: wavPath,
    sourceKind: "audio",
    startMs: 0,
    durationMs: 2000,
  });

  const renderRes = await renderFlowEditorComposition({
    spec: toFlowRenderSpec(comp),
    outputPath: mp4Path,
    subtitleAssPath: assPath,
  });
  const rendered = renderRes.probe;
  assert.equal(fs.existsSync(mp4Path), true);
  assert.ok(rendered.byteSize > 10_000);
  assert.equal(rendered.width, 1280);
  assert.equal(rendered.height, 720);
  assert.equal(rendered.videoCodec, "h264");
  assert.equal(rendered.audioCodec, "aac");

  // Reject expiring signed URL & 0-byte candidate
  const badToken = validateExportCandidate({
    format: "mp4",
    category: "video",
    byteSize: 1024,
    storagePath: "https://x.supabase.co/storage/v1/object/sign/renders/a.mp4?token=abc",
    resolution: "1280x720",
    durationSec: 2,
  });
  assert.equal(badToken.valid, false);

  const mgr = createExportManager();
  const rec = mgr.registerExport({
    userId: "user_08",
    projectId: "proj_08",
    compositionVersion: 1,
    outputAssetId: "asset_mp4_08",
    outputName: "phase08-ep01-export.mp4",
    category: "video",
    format: "mp4",
    language: "te",
    resolution: `${rendered.width}x${rendered.height}`,
    aspectRatio: "16:9",
    fps: 24,
    durationSec: rendered.durationSec,
    byteSize: rendered.byteSize,
    storagePath: "user_08/exports/phase08-ep01-export.mp4",
    isRawVisualMaster: false,
    ffprobeVerified: true,
  });
  assert.equal(rec.validationStatus, "verified");

  const allowedDl = mgr.requestAuthorizedDownload(rec.exportId, "user_08");
  assert.equal(allowedDl.allowed, true);
  const blockedOtherUser = mgr.requestAuthorizedDownload(rec.exportId, "other_user");
  assert.equal(blockedOtherUser.allowed, false);

  const pkg = mgr.buildPublishPackageManifest({
    userId: "user_08",
    projectId: "proj_08",
    exportIds: [rec.exportId],
    title: "Phase 08 Telugu Episode 01",
    description: "Ready-to-publish export package.",
    tags: ["telugu", "ai-tools"],
    hashtags: ["#CreatorFlowAI"],
    socialCaptions: { youtube: "Full Telugu tutorial" },
    pinnedCommentDraft: "Comment TOOLS",
  });
  assert.equal(pkg.includedExportIds.length, 1);
  assert.equal(pkg.requiresBackgroundWorkerZip, false);
});

test("Scenario B & C: Exact-version Human Approval, edit invalidation, Asia/Kolkata schedule & duplicate block", () => {
  const engine = createFlowPublishEngine();
  const yt = engine.connectMockAccount({
    userId: "u1",
    platform: "youtube",
    accountLabel: "ProdXStore Telugu",
    handle: "@prodxstore_te",
  });

  const utcSlot = convertLocalSlotToUtcIso("2026-12-06", "10:00", "Asia/Kolkata");
  assert.equal(utcSlot, "2026-12-06T04:30:00.000Z");

  const draft = engine.createDraft({
    userId: "u1",
    projectId: "p1",
    language: "te",
    platform: "youtube",
    connectionId: yt.connectionId,
    title: "Ep 01 Original Title",
    description: "Original description",
    hashtags: ["#AITools"],
    finalRenderAssetId: "render_01",
    finalRenderHash: "hash_r01_v1",
    thumbnailHash: "hash_t01_v1",
    visibility: "public",
    timezone: "Asia/Kolkata",
    scheduledLocalDisplay: "2026-12-06 10:00 (Asia/Kolkata)",
    scheduledAtUtcIso: utcSlot,
  });

  // Unapproved draft cannot publish
  const unapprovedAttempt = engine.executeMockPublishJob(draft.postId);
  assert.equal(unapprovedAttempt.ok, false);

  // Agent cannot self-approve
  assert.throws(() =>
    engine.approveDraftExactVersion({ postId: draft.postId, approverId: "A20", approverIsHuman: false }),
  );

  // Human approves exact hash
  engine.approveDraftExactVersion({ postId: draft.postId, approverId: "human_1", approverIsHuman: true });
  assert.equal(draft.approvalState, "approved");

  // Editing title invalidates prior approval
  engine.updateDraftMetadataOrMedia(draft.postId, { title: "Ep 01 Modified Title" });
  assert.equal(draft.approvalState, "reapproval_required");

  // Re-approve new version & run simulated publish + verify idempotency duplicate block
  engine.approveDraftExactVersion({ postId: draft.postId, approverId: "human_1", approverIsHuman: true });
  const pubOk = engine.executeMockPublishJob(draft.postId);
  assert.equal(pubOk.ok, true);
  assert.equal(pubOk.post.publishState, "simulated_published");

  const dup = engine.executeMockPublishJob(draft.postId);
  assert.equal(dup.ok, false);
  assert.equal(dup.duplicateBlocked, true);
});

test("Scenario D & G: Multilingual EN/TE/HI branches sharing Visual Master + Timeout/Auth failure handling", () => {
  const engine = createFlowPublishEngine();
  const yt = engine.connectMockAccount({ userId: "u1", platform: "youtube", accountLabel: "YT", handle: "@yt" });
  const ig = engine.connectMockAccount({ userId: "u1", platform: "instagram", accountLabel: "IG", handle: "@ig" });

  // Same rawVisualMasterAssetId reused across EN & TE without regeneration
  const masterId = "master_visual_v1";
  const enDraft = engine.createDraft({
    userId: "u1",
    projectId: "p1",
    language: "en",
    platform: "youtube",
    connectionId: yt.connectionId,
    title: "EN Branch",
    description: "English branch reusing visual master",
    hashtags: ["#AI"],
    finalRenderAssetId: masterId,
    finalRenderHash: "h_en_branch",
    thumbnailHash: "t_en",
    visibility: "public",
    timezone: "UTC",
    scheduledLocalDisplay: "2026-12-06 10:00 (UTC)",
    scheduledAtUtcIso: "2026-12-06T10:00:00.000Z",
  });
  const teDraft = engine.createDraft({
    userId: "u1",
    projectId: "p1",
    language: "te",
    platform: "instagram",
    connectionId: ig.connectionId,
    title: "TE Branch",
    description: "Telugu branch reusing visual master",
    hashtags: ["#TeluguAI"],
    finalRenderAssetId: masterId,
    finalRenderHash: "h_te_branch",
    thumbnailHash: "t_te",
    visibility: "public",
    timezone: "Asia/Kolkata",
    scheduledLocalDisplay: "2026-12-06 10:00 (Asia/Kolkata)",
    scheduledAtUtcIso: "2026-12-06T04:30:00.000Z",
  });
  assert.equal(enDraft.finalRenderAssetId, teDraft.finalRenderAssetId);
  assert.notEqual(enDraft.idempotencyKey, teDraft.idempotencyKey);

  // Uncertain timeout -> reconciliation_required
  engine.approveDraftExactVersion({ postId: enDraft.postId, approverId: "h1", approverIsHuman: true });
  const timeoutRes = engine.executeMockPublishJob(enDraft.postId, { simulateTimeoutUncertain: true });
  assert.equal(timeoutRes.ok, false);
  assert.equal(timeoutRes.post.publishState, "reconciliation_required");

  // Expired account blocks publishing cleanly
  engine.setConnectionStatus(ig.connectionId, "expired");
  engine.approveDraftExactVersion({ postId: teDraft.postId, approverId: "h1", approverIsHuman: true });
  const expiredAttempt = engine.executeMockPublishJob(teDraft.postId);
  assert.equal(expiredAttempt.ok, false);
  assert.match(expiredAttempt.message, /expired/i);

  assert.equal(SOCIAL_PLATFORM_CAPABILITY_MATRIX.youtube.supportsCommentToDm, false);
});

test("Scenario E, F & Security: Analytics provenance, zero-baseline delta, Comment TOOLS & RLS SQL", () => {
  assert.equal(computeSafeDeltaPercent(10, 0).deltaLabel, "N/A (no prior baseline)");
  assert.equal(computeSafeDeltaPercent(null, 100).deltaLabel, "Unavailable");

  const snap = buildAnalyticsSnapshot({
    period: "30d",
    platformFilter: "all",
    useSampleSocialFixtures: true,
    internalCounts: {
      projectsCreated: 4,
      projectsCompleted: 2,
      totalJobs: 3,
      completedJobs: 2,
      failedJobs: 0,
      retriedJobs: 0,
      creditsConsumed: 12,
      visualMastersReusedCount: 1,
      nativeZeroCostOperationsCount: 2,
    },
  });
  assert.ok(snap.dataSourceBanner.includes("SAMPLE DATA FIXTURE"));
  assert.equal(snap.productionFinOps.actualExternalProviderUsd, 0);
  const li = snap.platformBreakdown.find((p) => p.platform === "linkedin");
  assert.equal(li?.provenance, "unavailable");
  assert.equal(li?.views, null);

  // Comment automation check
  const cEngine = createCommentAutomationEngine([
    {
      ruleId: "rule_08",
      userId: "u1",
      seriesId: "s1",
      platform: "instagram",
      keyword: "TOOLS",
      vaultCollectionId: "col1",
      vaultResourceUrl: "https://creatorflowai.prodxstore.com/vault",
      replyTemplate: "Hi {{handle}}: {{resource_url}}",
      requiresApproval: false,
      isEnabled: true,
      rateLimitPerHour: 10,
      cooldownMinutes: 60,
    },
  ]);
  const res = cEngine.processMockWebhookEvent("rule_08", {
    eventIdempotencyKey: "evt_p08",
    platform: "instagram",
    commenterHandle: "@viewer1",
    commentText: "Send TOOLS",
    receivedAtIso: "2026-12-02T12:00:00Z",
  });
  assert.equal(res.status, "simulated_sent");
  assert.equal(res.outboundApiCalled, false);

  // Route permissions & RLS SQL
  const connGate = FEATURES.find((f) => f.id === "connections");
  assert.ok(connGate?.paths.includes("/approvals"));
  assert.equal(isHiddenPath("/marketplace"), true);

  const sql = fs.readFileSync(
    path.resolve("supabase/migrations/20261202000300_phase08_export_publish_analytics.sql"),
    "utf8",
  );
  assert.ok(sql.includes("ENABLE ROW LEVEL SECURITY"));
  assert.ok(sql.includes("auth.uid() = user_id"));
});
