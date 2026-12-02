/**
 * Phase 07 — Content Factory Multi-Output Repurposing Engine (§18).
 *
 * Converts one master topic / visual master asset into multiple derivative content outputs
 * (Long Video script outline, Short Reel/Clip script, 5-slide Carousel, Thumbnail Brief,
 * Audiobook/Voiceover narration, LinkedIn Post, Instagram Caption) WITHOUT duplicating expensive video renders.
 */

import type { BrandKitProfile } from "./templates-brand-manager";

export type ContentFactoryOutputKind =
  | "long_video"
  | "short_reel"
  | "carousel"
  | "thumbnail_brief"
  | "voiceover_script"
  | "linkedin_post"
  | "instagram_caption";

export type ContentFactoryItem = {
  itemId: string;
  kind: ContentFactoryOutputKind;
  title: string;
  language: "en" | "te" | "hi";
  aspectRatio: "16:9" | "9:16" | "1:1";
  reusesMasterAssetId: string | null;
  draftCopy: string;
  requiresApproval: true;
  estimatedExtraCredits: number;
};

export type ContentFactoryBundle = {
  bundleId: string;
  topic: string;
  masterVisualAssetId: string | null;
  brandKitName: string | null;
  outputs: ContentFactoryItem[];
  createdAt: string;
};

export function generateContentFactoryBundle(input: {
  topic: string;
  language: "en" | "te" | "hi";
  masterVisualAssetId?: string | null;
  brandKit?: BrandKitProfile | null;
  kinds?: ContentFactoryOutputKind[];
}): ContentFactoryBundle {
  const topic = input.topic.trim();
  if (!topic) throw new Error("Content Factory topic is required.");
  const kinds: ContentFactoryOutputKind[] = input.kinds ?? [
    "long_video",
    "short_reel",
    "carousel",
    "thumbnail_brief",
    "voiceover_script",
    "linkedin_post",
    "instagram_caption",
  ];
  const cta = input.brandKit?.defaultCta || "Comment TOOLS for the resource pack";
  const masterId = input.masterVisualAssetId ?? null;

  const localizedHook =
    input.language === "te"
      ? `${topic} — తెలుగులో పూర్తి ప్రాక్టికల్ వర్క్‌ఫ్లో`
      : input.language === "hi"
        ? `${topic} — क्रिएटर्स के लिए स्टेप-बाय-स्टेप गाइड`
        : `${topic} — Complete Practical Creator Breakdown`;

  const outputs: ContentFactoryItem[] = kinds.map((kind, i) => {
    const aspectRatio: "16:9" | "9:16" | "1:1" =
      kind === "short_reel" ? "9:16" : kind === "carousel" ? "1:1" : "16:9";
    return {
      itemId: `cf_out_${i + 1}_${kind}`,
      kind,
      title: `${localizedHook} [${kind.replace("_", " ")}]`,
      language: input.language,
      aspectRatio,
      reusesMasterAssetId: masterId,
      draftCopy:
        kind === "carousel"
          ? `Slide 1: ${localizedHook}\nSlide 2: Core workflow bottleneck\nSlide 3: Practical tool step\nSlide 4: Real verification check\nSlide 5: ${cta}`
          : kind === "thumbnail_brief"
            ? `Subject focus + bold 3-word badge for "${topic}". Colors: ${input.brandKit?.primaryColor ?? "#7C3AED"}.`
            : `${localizedHook}\n\nReuses Visual Master (${masterId ?? "draft-master"}) across multi-output format "${kind}". CTA: ${cta}`,
      requiresApproval: true,
      estimatedExtraCredits: kind === "long_video" ? 2 : 0,
    };
  });

  return {
    bundleId: `cfb_${Math.random().toString(36).slice(2, 10)}`,
    topic,
    masterVisualAssetId: masterId,
    brandKitName: input.brandKit?.name ?? null,
    outputs,
    createdAt: new Date().toISOString(),
  };
}
