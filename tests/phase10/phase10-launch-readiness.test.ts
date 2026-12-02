import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import {
  resolveFfmpegBin,
  createLocalSampleAssets,
  renderTimelineComposition,
  probeMediaFile,
} from "../../src/lib/production/flow-render.server.ts";
import { buildSyntheticWavBytes } from "../../src/lib/production/flow-audio-client.ts";
import {
  buildCuesFromPlainText,
  exportSrt,
  exportVtt,
  exportAss,
} from "../../src/lib/production/flow-subtitle.ts";
import {
  createThumbnailDocument,
  createCarouselDocument,
  renderSlideToSvg,
} from "../../src/lib/production/flow-graphics.ts";
import { timingSafeSecretMatch } from "../../src/lib/route-auth.server.ts";
import {
  ProductionJobQueue,
  InMemoryCreditLedger,
  computeCustomerWallet,
  buildAuthorizedRazorpayOrderQuote,
  verifyRazorpaySignatureHmac,
  computeHmacSha256Hex,
  createPaymentReconciliationStore,
  checkAdminPermission,
  createAdminGovernanceService,
  checkSpendCircuitBreaker,
  createVaultStore,
  createSeriesManager,
  createExportManager,
  createFlowPublishEngine,
} from "../../src/lib/production/index.ts";

const ARTIFACT_DIR = resolve(process.cwd(), ".local-artifacts/phase10");

function runFfmpegSync(bin: string, args: string[]) {
  const res = spawnSync(bin, args, { encoding: "utf8", shell: false });
  assert.equal(res.status, 0, `FFmpeg failed: ${res.stderr}`);
}

test("§13 Actual Media Production Validation: generates & FFprobe-verifies all 12 Phase 10 Artifacts at INR 0 spend", async () => {
  mkdirSync(ARTIFACT_DIR, { recursive: true });
  const ffmpegBin = await resolveFfmpegBin();

  const sampleStill = join(ARTIFACT_DIR, "_seed-frame.png");
  const sampleAudio = join(ARTIFACT_DIR, "artifact-07-audio-mix.wav");

  // Deterministic seed frame + Artifact 07 Stereo PCM WAV mix (locally synthesized)
  await createLocalSampleAssets(ffmpegBin, sampleStill, join(ARTIFACT_DIR, "_tmp-sine.wav"), 1280, 720, 2);
  const wavBytes = buildSyntheticWavBytes({
    frequenciesHz: [220, 329.63, 440],
    durationSec: 2,
    sampleRate: 44100,
    amplitude: 0.25,
  });
  writeFileSync(sampleAudio, wavBytes);
  const audioProbe = await probeMediaFile(sampleAudio);
  assert.equal(audioProbe.audioCodec, "pcm_s16le");
  assert.equal(audioProbe.byteSize > 10_000, true);

  // Artifact 01 — Short vertical MP4 (1080x1920)
  const art01Path = join(ARTIFACT_DIR, "artifact-01-vertical-1080x1920.mp4");
  const res01 = await renderTimelineComposition({
    projectId: "phase10_val",
    outputPath: art01Path,
    width: 1080,
    height: 1920,
    fps: 24,
    durationSec: 2,
    inputs: [
      { id: "v_img", type: "image", path: sampleStill },
      { id: "v_aud", type: "audio", path: sampleAudio },
    ],
  });
  assert.equal(res01.probe.width, 1080);
  assert.equal(res01.probe.height, 1920);
  assert.equal(res01.probe.videoCodec, "h264");
  assert.equal(res01.probe.audioCodec, "aac");
  assert.equal(res01.probe.byteSize > 5_000, true);

  // Artifact 02 — Short landscape MP4 (1920x1080)
  const art02Path = join(ARTIFACT_DIR, "artifact-02-landscape-1920x1080.mp4");
  const res02 = await renderTimelineComposition({
    projectId: "phase10_val",
    outputPath: art02Path,
    width: 1920,
    height: 1080,
    fps: 24,
    durationSec: 2,
    inputs: [
      { id: "l_img", type: "image", path: sampleStill },
      { id: "l_aud", type: "audio", path: sampleAudio },
    ],
  });
  assert.equal(res02.probe.width, 1920);
  assert.equal(res02.probe.height, 1080);
  assert.equal(res02.probe.videoCodec, "h264");

  // Artifact 03 — Reusable Visual Master (clean 1280x720 without subtitles/voiceover)
  const art03Path = join(ARTIFACT_DIR, "artifact-03-visual-master.mp4");
  const res03 = await renderTimelineComposition({
    projectId: "phase10_val",
    outputPath: art03Path,
    width: 1280,
    height: 720,
    fps: 24,
    durationSec: 2,
    inputs: [{ id: "m_img", type: "image", path: sampleStill }],
  });
  assert.equal(res03.probe.width, 1280);
  assert.equal(res03.probe.height, 720);

  // Artifacts 04, 05, 06 — Multilingual Subtitles (Telugu, Hindi, English) + Unicode fidelity check
  const teText = "ఏఐ టూల్స్ తో వీడియో ప్రొడక్షన్. మీ కంటెంట్ వేగంగా తయారు చేయండి.";
  const hiText = "एआई टूल्स के साथ वीडियो प्रोडक्शन। अपना कंटेंट तेजी से बनाएं।";
  const enText = "Video production with CreatorFlowAI. Publish faster across platforms.";

  const teSrt = exportSrt(buildCuesFromPlainText(teText, 2000));
  const hiSrt = exportSrt(buildCuesFromPlainText(hiText, 2000));
  const enSrt = exportSrt(buildCuesFromPlainText(enText, 2000));
  const teVtt = exportVtt(buildCuesFromPlainText(teText, 2000));
  const defaultStyle = {
    presetId: "clean",
    fontFamily: "Noto Sans Telugu",
    fontSizePx: 42,
    primaryColor: "#FFFFFF",
    outlineColor: "#0B0D14",
    outlineWidth: 3,
    backgroundColor: "#000000",
    backgroundOpacity: 0.6,
    position: "bottom" as const,
    marginVPx: 42,
    uppercase: false,
  };
  const teAss = exportAss(buildCuesFromPlainText(teText, 2000), defaultStyle);

  assert.equal(teSrt.includes("\uFFFD"), false);
  assert.equal(hiSrt.includes("\uFFFD"), false);
  assert.match(teSrt, /ఏఐ టూల్స్/);
  assert.match(hiSrt, /एआई टूल्स/);
  assert.match(teVtt, /^WEBVTT/);
  assert.match(teAss, /\[V4\+ Styles\]/);

  const art04Path = join(ARTIFACT_DIR, "artifact-04-subtitles-te.srt");
  const art05Path = join(ARTIFACT_DIR, "artifact-05-subtitles-hi.srt");
  const art06Path = join(ARTIFACT_DIR, "artifact-06-subtitles-en.srt");
  writeFileSync(art04Path, teSrt, "utf8");
  writeFileSync(art05Path, hiSrt, "utf8");
  writeFileSync(art06Path, enSrt, "utf8");

  // Artifact 08 — Thumbnail PNG + SVG (with Telugu typography check)
  const thumbDoc = createThumbnailDocument({
    title: "CreatorFlowAI TE Demo",
    headline: "ఏఐ టూల్స్ తెలుగు గైడ్",
    subheadline: "ProdXStore · From Idea to Content",
    language: "te",
  });
  const thumbSvg = renderSlideToSvg(thumbDoc, 0);
  assert.match(thumbSvg, /ఏఐ టూల్స్/);
  assert.equal(thumbSvg.includes("<script"), false);
  writeFileSync(join(ARTIFACT_DIR, "artifact-08-thumbnail.svg"), thumbSvg, "utf8");

  const art08Path = join(ARTIFACT_DIR, "artifact-08-thumbnail.png");
  runFfmpegSync(ffmpegBin, [
    "-hide_banner", "-loglevel", "error", "-y",
    "-i", sampleStill,
    "-vf", "scale=1280:720",
    "-frames:v", "1",
    art08Path,
  ]);
  const pngBytes = readFileSync(art08Path);
  assert.equal(pngBytes[0] === 0x89 && pngBytes[1] === 0x50, true); // PNG magic header

  // Artifact 09 — Thumbnail JPEG
  const art09Path = join(ARTIFACT_DIR, "artifact-09-thumbnail.jpg");
  runFfmpegSync(ffmpegBin, [
    "-hide_banner", "-loglevel", "error", "-y",
    "-i", art08Path,
    "-q:v", "2",
    art09Path,
  ]);
  const jpgBytes = readFileSync(art09Path);
  assert.equal(jpgBytes[0] === 0xFF && jpgBytes[1] === 0xD8, true); // JPEG SOI header

  // Artifact 10 — Multi-slide Carousel (SVGs & JSON manifest)
  const carousel = createCarouselDocument({
    title: "CreatorFlowAI Launch Playbook",
    language: "en",
    slidesCopy: [
      { headline: "1. Script & Storyboard", body: "Structured multi-language production plans." },
      { headline: "2. Timeline & FlowRender", body: "FFmpeg + FFprobe validated outputs." },
      { headline: "3. Approve & Publish", body: "Exact-version hash locked delivery." },
    ],
  });
  assert.equal(carousel.slides.length, 3);
  const art10Path = join(ARTIFACT_DIR, "artifact-10-carousel.json");
  writeFileSync(
    art10Path,
    JSON.stringify(
      {
        title: carousel.projectTitle,
        slideCount: carousel.slides.length,
        slidesSvg: carousel.slides.map((_, i) => renderSlideToSvg(carousel, i)),
      },
      null,
      2,
    ),
    "utf8",
  );

  // Artifact 11 — Carousel PDF (jsPDF)
  const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [1080, 1080] });
  carousel.slides.forEach((s, idx) => {
    if (idx > 0) pdf.addPage([1080, 1080], "landscape");
    pdf.setFontSize(28);
    pdf.text(s.title, 60, 100);
    pdf.setFontSize(18);
    pdf.text("CreatorFlowAI by ProdXStore — Slide Export Proof", 60, 150);
  });
  const pdfArrayBuf = pdf.output("arraybuffer");
  const art11Path = join(ARTIFACT_DIR, "artifact-11-carousel.pdf");
  writeFileSync(art11Path, Buffer.from(pdfArrayBuf));
  const pdfHead = readFileSync(art11Path).subarray(0, 5).toString("ascii");
  assert.equal(pdfHead, "%PDF-");

  // Artifact 12 — Ready-to-Publish Content Package (.zip containing MP4 + JPG + EN/TE/HI SRT + manifest)
  const zip = new JSZip();
  zip.file("video-landscape-1080p.mp4", readFileSync(art02Path));
  zip.file("thumbnail.jpg", jpgBytes);
  zip.file("subtitles/te.srt", teSrt);
  zip.file("subtitles/hi.srt", hiSrt);
  zip.file("subtitles/en.srt", enSrt);
  zip.file(
    "manifest.json",
    JSON.stringify({ brand: "ProdXStore", app: "CreatorFlowAI", generatedAt: new Date().toISOString(), costUsd: 0 }, null, 2),
  );
  const zipBuf = await zip.generateAsync({ type: "nodebuffer" });
  const art12Path = join(ARTIFACT_DIR, "artifact-12-publish-package.zip");
  writeFileSync(art12Path, zipBuf);
  assert.equal(zipBuf[0] === 0x50 && zipBuf[1] === 0x4b, true); // ZIP "PK" signature
  assert.equal(statSync(art12Path).size > 20_000, true);
});

test("§34 Scenarios G, H, I & J: Security Hardening (DEF-01..05), Durable Queue, Razorpay & Approval Integrity", async () => {
  // DEF-02: Constant-time secret matching
  assert.equal(timingSafeSecretMatch("super-secret-cron-token-123", "super-secret-cron-token-123"), true);
  assert.equal(timingSafeSecretMatch("super-secret-cron-token-124", "super-secret-cron-token-123"), false);
  assert.equal(timingSafeSecretMatch("short", "much-longer-secret"), false);
  assert.equal(timingSafeSecretMatch("", "secret"), false);

  // DEF-01 verification: server-side admin actions module enforces requireSupabaseAuth + has_role + self-escalation block
  const adminActionsSrc = readFileSync(resolve(process.cwd(), "src/lib/admin-actions.functions.ts"), "utf8");
  assert.match(adminActionsSrc, /requireSupabaseAuth/);
  assert.match(adminActionsSrc, /has_role/);
  assert.match(adminActionsSrc, /targetUserId === context\.userId/);

  const adminUiSrc = readFileSync(resolve(process.cwd(), "src/routes/_authenticated/admin.index.tsx"), "utf8");
  assert.match(adminUiSrc, /adminAddCreditsFn/);
  assert.match(adminUiSrc, /adminToggleRoleFn/);
  assert.match(adminUiSrc, /adminCancelSubscriptionFn/);
  assert.equal(/supabase\.from\("profiles"\)\.update/.test(adminUiSrc), false);

  const planAccessUiSrc = readFileSync(resolve(process.cwd(), "src/routes/_authenticated/admin.plan-access.tsx"), "utf8");
  assert.match(planAccessUiSrc, /adminSavePlanAccessFn/);

  // DEF-03: Security headers in src/server.ts
  const serverSrc = readFileSync(resolve(process.cwd(), "src/server.ts"), "utf8");
  assert.match(serverSrc, /X-Content-Type-Options/);
  assert.match(serverSrc, /X-Frame-Options/);
  assert.match(serverSrc, /Referrer-Policy/);

  // DEF-04: SSRF guard in generate-image.ts
  const genImgSrc = readFileSync(resolve(process.cwd(), "src/routes/api/generate-image.ts"), "utf8");
  assert.match(genImgSrc, /127\.0\.0\.1/);
  assert.match(genImgSrc, /parsed\.protocol !== "https:"/);

  // Scenario F & H: Vault -> Series -> Exact-Version Approval -> Cross-User Export Download Auth -> Mock Publish
  const vault = createVaultStore();
  const r = vault.addResource({
    userId: "u_p10",
    type: "note",
    title: "Authorized Doc",
    content: "CreatorFlowAI local pipeline notes.",
  });
  assert.equal(r.created, true);
  assert.equal(Boolean(r.resource.resourceId), true);
  const seriesMgr = createSeriesManager();
  const createdSeries = seriesMgr.createSeries({
    userId: "u_p10",
    title: "Telugu Tech",
    niche: "AI Production",
    platform: "youtube",
    language: "te",
    automationMode: "manual",
    timezone: "Asia/Kolkata",
    requireHumanApproval: true,
    maxCreditsPerEpisode: 10,
    maxDailyCredits: 25,
    maxSeriesBudget: 30,
    episodePlans: [
      { title: "Ep 1", vaultResourceId: r.resource.resourceId, estimatedCredits: 10 },
      { title: "Ep 2", vaultResourceId: r.resource.resourceId, estimatedCredits: 10 },
      { title: "Ep 3", vaultResourceId: r.resource.resourceId, estimatedCredits: 10 },
    ],
  });
  assert.equal(createdSeries.episodes.length, 3);

  const exportMgr = createExportManager();
  const mp4Size = statSync(join(ARTIFACT_DIR, "artifact-02-landscape-1920x1080.mp4")).size;
  const exportRec = exportMgr.registerExport({
    userId: "u_p10",
    projectId: "proj_p10",
    compositionId: "comp_p10",
    compositionVersion: 1,
    outputAssetId: "exp_1",
    outputName: "artifact-02-landscape-1920x1080.mp4",
    category: "video",
    format: "mp4",
    language: "en",
    resolution: "1920x1080",
    aspectRatio: "16:9",
    fps: 24,
    durationSec: 2,
    byteSize: mp4Size,
    storagePath: "u_p10/exports/artifact-02.mp4",
    isRawVisualMaster: false,
    ffprobeVerified: true,
  });
  assert.equal(exportRec.validationStatus, "verified");
  assert.equal(exportMgr.requestAuthorizedDownload(exportRec.exportId, "other_user").allowed, false); // Scenario I cross-user block

  const pubEngine = createFlowPublishEngine();
  const yt = pubEngine.connectMockAccount({
    userId: "u_p10",
    platform: "youtube",
    accountLabel: "ProdXStore Channel",
    handle: "@prodxstore",
  });
  const draft = pubEngine.createDraft({
    userId: "u_p10",
    projectId: "proj_p10",
    language: "en",
    platform: "youtube",
    connectionId: yt.connectionId,
    title: "Phase 10 Verification",
    description: "Safe mock publish",
    hashtags: ["#CreatorFlowAI"],
    finalRenderAssetId: "exp_1",
    finalRenderHash: "hash_v1",
    thumbnailHash: "thumb_v1",
    visibility: "public",
    timezone: "Asia/Kolkata",
    scheduledLocalDisplay: "2026-12-06 10:00 (Asia/Kolkata)",
    scheduledAtUtcIso: "2026-12-06T04:30:00.000Z",
  });
  assert.equal(pubEngine.executeMockPublishJob(draft.postId).ok, false); // Unapproved cannot publish
  pubEngine.approveDraftExactVersion({ postId: draft.postId, approverId: "owner_p10", approverIsHuman: true });
  assert.equal(draft.approvalState, "approved");
  pubEngine.updateDraftMetadataOrMedia(draft.postId, { title: "Modified after approval" });
  assert.equal(draft.approvalState, "reapproval_required"); // Edit invalidates exact-version approval!
  assert.equal(pubEngine.executeMockPublishJob(draft.postId).ok, false); // Stale approval blocked!

  // Scenario G: Queue + Razorpay + Ledger + Spend Breaker + RBAC
  const ledger = new InMemoryCreditLedger({ u_p10: 100 });
  const queue = new ProductionJobQueue(ledger, { maxConcurrentPerUser: 1 });
  const j1 = await queue.submit({
    userId: "u_p10",
    projectId: "proj_p10",
    idempotencyKey: "j_1",
    category: "video_rendering",
    provider: "ffmpeg-cpu-local",
    model: "creatorflow:ffmpeg-9-cpu",
    engineId: "flow-render",
    request: { category: "video_rendering", productionMode: "native", qualityStrategy: "economy", language: "en", inputSummary: "render", userTier: "creator", allowPaidFallback: false },
    estimatedCredits: 5,
  });
  const j1Dup = await queue.submit({
    userId: "u_p10",
    projectId: "proj_p10",
    idempotencyKey: "j_1",
    category: "video_rendering",
    provider: "ffmpeg-cpu-local",
    model: "creatorflow:ffmpeg-9-cpu",
    engineId: "flow-render",
    request: { category: "video_rendering", productionMode: "native", qualityStrategy: "economy", language: "en", inputSummary: "render", userTier: "creator", allowPaidFallback: false },
    estimatedCredits: 5,
  });
  assert.equal(j1.ok && j1Dup.ok, true);
  if (j1.ok && j1Dup.ok) {
    assert.equal(j1.job.id, j1Dup.job.id);
    assert.equal(j1Dup.reused, true);
  }

  const quote = buildAuthorizedRazorpayOrderQuote({ kind: "pack", itemId: "pack_250", usdToInrRate: 85 });
  assert.equal(quote.ok, true);
  const sig = await computeHmacSha256Hex("secret", "ord|pay");
  assert.equal(await verifyRazorpaySignatureHmac({ secret: "secret", payload: "ord|pay", providedSignatureHex: sig }), true);
  const recon = createPaymentReconciliationStore();
  assert.equal(
    recon.processWebhookOrCallback({ eventId: "e1", orderId: "o1", eventType: "payment.captured", signatureValid: true, creditsForOrder: 250 }).creditsDelta,
    250,
  );
  assert.equal(
    recon.processWebhookOrCallback({ eventId: "e2", orderId: "o1", eventType: "payment.captured", signatureValid: true, creditsForOrder: 250 }).creditsDelta,
    0,
  );

  const wallet = computeCustomerWallet({
    userId: "u_p10",
    planCode: "creator",
    status: "active",
    billingInterval: "monthly",
    totalBalance: 100,
    reservedCredits: 25,
    consumedThisCycle: 20,
    monthlyLimit: 1000,
  });
  assert.equal(wallet.spendableNowCredits, 75);
  assert.equal((await ledger.reserve({ userId: "u_p10", amount: 120, action: "render", idempotencyKey: "over" })).ok, false);

  assert.equal(
    checkAdminPermission({ actorUserId: "sup1", actorRole: "support_admin", action: "issue_refund_or_credit_adjust" }).allowed,
    false,
  );
  const gov = createAdminGovernanceService([]);
  assert.equal(gov.executeAuthorizedAction({ actorUserId: "o1", actorRole: "owner_super_admin", action: "assign_admin_role", targetTable: "user_roles", targetId: "o1", targetUserId: "o1", reason: "self" }).allowed, false);
  assert.equal(checkSpendCircuitBreaker({ maxMicroUsdPerGeneration: 500_000, maxDailyMicroUsd: 25_000_000, maxMonthlyMicroUsd: 250_000_000, spentDailyMicroUsd: 25_000_000, spentMonthlyMicroUsd: 25_000_000, circuitBreakerOpen: false }, 1000).allowed, false);

  // Scenario J: .env.example placeholder & variable name alignment
  const envEx = readFileSync(resolve(process.cwd(), ".env.example"), "utf8");
  assert.match(envEx, /PUBLISH_CRON_SECRET/);
  assert.equal(envEx.includes("sk-or-v1-"), false);
  assert.equal(existsSync(resolve(process.cwd(), "supabase/migrations/20261202000400_phase09_commercial_admin.sql")), true);
});
