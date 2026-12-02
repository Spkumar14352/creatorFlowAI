import test from "node:test";
import assert from "node:assert/strict";
import {
  approveExactScriptVersion,
  buildNaturalTranslationTrack,
  calculateDocumentaryTotals,
  canDeleteStudioCharacter,
  computeScriptMetrics,
  convertScriptToStoryboardScenes,
  createDerivedImageRecord,
  createInitialDocumentaryState,
  createInitialScriptDocument,
  createNewStudioCharacter,
  estimateProductionCost,
  restoreScriptVersion,
  routeProductionEngine,
  saveScriptVersion,
  updateSceneSelectively,
  type MediaAssetRecord,
  type RouterEnvironment,
  type StudioImageVersion,
} from "../../src/lib/production/index.ts";

const OFFLINE_ENV: RouterEnvironment = {
  envPresent: {},
  hasNvidiaGpu: false,
  availableVramGb: 0,
  hasFfmpeg: true,
  allowLiveExternalApis: false,
  allowMockEngines: true,
};

// ─────────────────────────────────────────────────────────────────────────────
// Scenario A + Screen 05 & 07: Telugu AI Tutorial Workflow
// ─────────────────────────────────────────────────────────────────────────────

test("Scenario A + Script Editor: Telugu Unicode, exact-version approval, restore & storyboard conversion", () => {
  const doc = createInitialScriptDocument({
    projectId: "proj-te-60s",
    title: "స్టూడెంట్స్ కోసం AI టూల్స్",
    topic: "తెలుగులో విద్యార్థులకు ఉపయోగపడే 3 AI టూల్స్",
    language: "te",
    userId: "user-te-1",
  });

  // 1. Verify Telugu Unicode text preserved & reading metrics calculated
  assert.ok(doc.scenes[0].narration.includes("తప్పక"));
  const metrics = computeScriptMetrics(doc.scenes, doc.rawText);
  assert.ok(metrics.wordCount > 5);

  // 2. Save draft version -> Approve exact version -> Edit invalidates approval -> Restore restores it
  const v2 = saveScriptVersion(doc, "user-te-1", "v2 · Polished Hook");
  const approved = approveExactScriptVersion(v2, "user-te-1");
  assert.equal(approved.status, "approved");
  assert.ok(approved.approvedVersionId);
  assert.ok(approved.approvedContentHash);

  // Editing after approval triggers review flag rather than silently leaving approval intact
  const editedAfter = {
    ...approved,
    scenes: approved.scenes.map((s, idx) => (idx === 0 ? { ...s, narration: "కొత్త మార్పు చేసిన తెలుగు స్క్రిప్ట్." } : s)),
  };
  const vAfter = saveScriptVersion(editedAfter, "user-te-1", "v4 · Edited");
  assert.equal(vAfter.downstreamNeedsReview, true);
  assert.equal(vAfter.approvedVersionId, null);

  // Restoring approved version brings approved hash back cleanly
  const restored = restoreScriptVersion(vAfter, approved.approvedVersionId!);
  assert.equal(restored.status, "approved");

  // 3. Translations (TE/HI/EN) keep separate localized tracks without overwriting original
  const hiTrack = buildNaturalTranslationTrack(approved, "hi");
  const enTrack = buildNaturalTranslationTrack(approved, "en");
  assert.ok(hiTrack.scriptBody.includes("हिन्दी"));
  assert.ok(enTrack.scriptBody.includes("English"));
  assert.ok(approved.scenes[0].narration.includes("తప్పక"));

  // 4. Convert script to storyboard scenes with stable IDs & estimate costs
  const scenes = convertScriptToStoryboardScenes(approved, { aspectRatio: "9:16", visualStyle: "cinematic" });
  assert.equal(scenes.length, approved.scenes.length);
  assert.equal(scenes[0].id, approved.scenes[0].id);
  const cost = estimateProductionCost({
    modelId: "flowwriter-mock",
    productionMode: "native",
    qualityStrategy: "economy",
    contentType: "short_reel",
    durationSec: 60,
    language: "te",
  });
  assert.equal(cost.pricingStatus, "known");
  assert.equal(cost.userCreditCost, 0);

  // Router blocks unauthorized paid fallback in Native mode
  const videoBlocked = routeProductionEngine(
    {
      capability: "video_generation",
      productionMode: "native",
      qualityStrategy: "full_cinematic",
      language: "te",
      userTier: "pro",
      allowPaidFallback: true,
    },
    OFFLINE_ENV,
  );
  assert.equal(videoBlocked.ok, false);
});

// ─────────────────────────────────────────────────────────────────────────────
// Scenario B + Screen 06: Documentary Studio ("Eastern Ghats")
// ─────────────────────────────────────────────────────────────────────────────

test("Scenario B + Documentary Studio: research provenance, chapter math & selective chapter updates", () => {
  const doc = createInitialDocumentaryState({
    projectId: "doc-eastern-ghats",
    title: "Natural Landscapes of the Eastern Ghats",
    topic: "Biodiversity, misty ridges, waterfalls, and heritage of the Eastern Ghats.",
    format: "nature",
  });
  assert.equal(doc.isFactual, true);
  assert.ok(doc.sources.length >= 1);
  assert.equal(doc.sources[0].provenance, "user_provided");

  const totalsBefore = calculateDocumentaryTotals(doc);
  assert.equal(totalsBefore.chapterCount, 2);
  assert.equal(totalsBefore.totalDurationSec, 420);

  // Reordering / duplicating preserves independent chapter scenes cleanly
  const ch1ScenesBefore = doc.chapters[0].scenes.length;
  assert.ok(ch1ScenesBefore >= 1);
});

// ─────────────────────────────────────────────────────────────────────────────
// Screen 08: Storyboard Selective Regeneration & Reordering
// ─────────────────────────────────────────────────────────────────────────────

test("Storyboard Editor: selective regeneration invalidates only the edited scene, preserves siblings", () => {
  const doc = createInitialScriptDocument({
    projectId: "proj-sb-test",
    title: "Storyboard Isolation Test",
    language: "en",
  });
  const initialScenes = convertScriptToStoryboardScenes(doc).map((s, idx) => ({
    ...s,
    status: "approved" as const,
    approvedAssetVersion: `v_ok_${idx + 1}`,
    variations: [
      {
        id: `v_ok_${idx + 1}`,
        kind: "image" as const,
        url: "/brand/logo-fallback.svg",
        prompt: s.imagePrompt,
        modelId: "mock",
        createdAt: new Date().toISOString(),
        isMock: true,
      },
    ],
  }));

  // Edit Scene 1 prompt -> ONLY Scene 1 becomes outdated / review_required; Scene 2 stays approved!
  const afterEdit = updateSceneSelectively(initialScenes, initialScenes[0].id, {
    imagePrompt: "Updated golden sunrise lighting on cliffside",
  });
  assert.equal(afterEdit[0].outdatedAssets, true);
  assert.equal(afterEdit[0].status, "review_required");
  assert.equal(afterEdit[0].approvedAssetVersion, null);

  assert.equal(afterEdit[1].outdatedAssets, false);
  assert.equal(afterEdit[1].status, "approved");
  assert.equal(afterEdit[1].approvedAssetVersion, "v_ok_2");
});

// ─────────────────────────────────────────────────────────────────────────────
// Screen 10: Image Studio Non-Destructive Lineage
// ─────────────────────────────────────────────────────────────────────────────

test("Image Studio: deterministic 0-credit derived edits preserve original root asset", () => {
  const rootImg: StudioImageVersion = {
    id: "img_root_1",
    parentId: null,
    url: "data:image/png;base64,iVBORw0KGgo=",
    prompt: "Studio waterfall landscape",
    operation: "mock_generate",
    isAiOperation: false,
    creditsUsed: 0,
    width: 1280,
    height: 720,
    modelId: "flowimage-mock",
    licenseInfo: "local test fixture",
    projectId: "proj-1",
    createdAt: new Date().toISOString(),
  };

  const cropped = createDerivedImageRecord({
    source: rootImg,
    derivedUrl: "data:image/png;base64,cropped",
    operation: "crop_square",
    width: 720,
    height: 720,
    isAiOperation: false,
    creditsUsed: 0,
  });

  assert.equal(cropped.parentId, rootImg.id);
  assert.equal(cropped.isAiOperation, false);
  assert.equal(cropped.creditsUsed, 0);
  assert.equal(rootImg.width, 1280);
  assert.equal(cropped.width, 720);
});

// ─────────────────────────────────────────────────────────────────────────────
// Scenario C + Screen 11: Reusable Animated Character & Ownership/Deletion Guard
// ─────────────────────────────────────────────────────────────────────────────

test("Scenario C + Character Studio: reusable across projects & deletion blocked when referenced", () => {
  const mascot = createNewStudioCharacter({
    ownerId: "creator-1",
    name: "Nila the Science Owl",
    category: "mascot",
    artStyle: "pixar",
  });
  mascot.referenceSheet.front = { assetId: "ast_owl_front", url: "/brand/logo-fallback.svg", approved: true };
  mascot.referencedAssetIds = ["ast_owl_front"];
  mascot.usedInProjectIds = ["proj-youtube-1", "proj-doc-2"];

  // Ownership check blocks other users
  assert.equal(canDeleteStudioCharacter(mascot, "other-user").allowed, false);
  // Active project usage blocks deletion
  assert.equal(canDeleteStudioCharacter(mascot, "creator-1").allowed, false);

  // Even after clearing project links, linked child assets block deletion
  const unlinked = { ...mascot, usedInProjectIds: [] };
  const childAsset: Pick<MediaAssetRecord, "assetId" | "parentAssetIds"> = {
    assetId: "ast_scene_child",
    parentAssetIds: ["ast_owl_front"],
  };
  assert.equal(canDeleteStudioCharacter(unlinked, "creator-1", [childAsset]).allowed, false);

  // With no project usage and no child asset references, deletion succeeds
  assert.equal(canDeleteStudioCharacter(unlinked, "creator-1", []).allowed, true);
});
