/**
 * Phase 07 — Screen 18 Templates & Multi-Brand Kit Manager (§17).
 *
 * Rules:
 *  - Applying a template creates an isolated clone brief for a project/episode and NEVER mutates the source template.
 *  - Applying a template costs 0 credits until actual media generation/rendering is invoked.
 *  - Brand Kits support multi-language EN/TE/HI voice guidance, logos, watermarks, colors & typography,
 *    and validate asset ownership before linking across studios.
 */

export type BrandKitProfile = {
  brandKitId: string;
  ownerId: string;
  name: string;
  isDefault: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  logoAssetId: string | null;
  watermarkAssetId: string | null;
  voiceToneByLanguage: {
    en: string;
    te: string;
    hi: string;
  };
  defaultCta: string;
  keywords: string[];
};

export type ReusableStudioTemplate = {
  templateId: string;
  slug: string;
  name: string;
  category:
    | "short_video"
    | "long_video"
    | "documentary"
    | "carousel"
    | "thumbnail"
    | "image"
    | "script_blueprint"
    | "series_blueprint";
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  defaultLanguage: "en" | "te" | "hi";
  requiredTier: "free" | "starter" | "creator" | "pro";
  sceneCount: number;
  structureNotes: string;
  defaultPromptTemplate: string;
  tags: string[];
};

export const BUILTIN_STUDIO_TEMPLATES: readonly ReusableStudioTemplate[] = [
  {
    templateId: "tpl_yt_long_explainer",
    slug: "youtube-telugu-tech-explainer",
    name: "YouTube Deep Dive Explainer (EN/TE/HI)",
    category: "long_video",
    aspectRatio: "16:9",
    defaultLanguage: "te",
    requiredTier: "starter",
    sceneCount: 8,
    structureNotes: "Cold hook -> Problem framing -> 4 tool walkthroughs -> Workflow recap -> CTA",
    defaultPromptTemplate: "Create a structured tutorial comparing practical workflow steps with clear visuals.",
    tags: ["youtube", "tutorial", "telugu", "tech"],
  },
  {
    templateId: "tpl_short_reel_60s",
    slug: "vertical-reel-60s-hook",
    name: "60s Viral Short / Reel Breakdown",
    category: "short_video",
    aspectRatio: "9:16",
    defaultLanguage: "en",
    requiredTier: "free",
    sceneCount: 5,
    structureNotes: "0-3s pattern interrupt -> 3 concise steps -> 5s loop CTA",
    defaultPromptTemplate: "Fast-paced vertical short with crisp subtitle pacing and clear takeaway.",
    tags: ["shorts", "reels", "fast-paced"],
  },
  {
    templateId: "tpl_doc_chapter",
    slug: "documentary-evidence-timeline",
    name: "Documentary Evidence Chapter Blueprint",
    category: "documentary",
    aspectRatio: "16:9",
    defaultLanguage: "en",
    requiredTier: "creator",
    sceneCount: 10,
    structureNotes: "Research thesis -> Chronological chapter beats -> Source-labeled visual cues",
    defaultPromptTemplate: "Narrated documentary episode grounding every claim in supplied citations.",
    tags: ["documentary", "timeline", "citations"],
  },
  {
    templateId: "tpl_carousel_5slide",
    slug: "carousel-5-slide-playbook",
    name: "5-Slide Actionable Playbook Carousel",
    category: "carousel",
    aspectRatio: "1:1",
    defaultLanguage: "en",
    requiredTier: "free",
    sceneCount: 5,
    structureNotes: "Cover headline -> 3 punchy visual slides -> Save/Follow CTA",
    defaultPromptTemplate: "High-contrast 5-slide social carousel with concise punchy slide copy.",
    tags: ["carousel", "linkedin", "instagram"],
  },
  {
    templateId: "tpl_thumb_ab",
    slug: "youtube-high-contrast-thumbnail",
    name: "YouTube High-Contrast Subject + 3-Word Hook",
    category: "thumbnail",
    aspectRatio: "16:9",
    defaultLanguage: "te",
    requiredTier: "starter",
    sceneCount: 1,
    structureNotes: "Foreground character silhouette + 3-word localized badge + glow backdrop",
    defaultPromptTemplate: "Subject left or right third, bold 3-word readable headline, uncluttered background.",
    tags: ["thumbnail", "youtube", "branding"],
  },
  {
    templateId: "tpl_series_10ep",
    slug: "10-episode-resource-series",
    name: "10-Episode Vault Resource Series Blueprint",
    category: "series_blueprint",
    aspectRatio: "16:9",
    defaultLanguage: "te",
    requiredTier: "creator",
    sceneCount: 10,
    structureNotes: "One episode per curated tool/resource with consistent series intro/outro & CTA",
    defaultPromptTemplate: "Convert 10 curated Virtual Vault items into a sequential 10-episode creator curriculum.",
    tags: ["series", "vault", "automation"],
  },
];

export type ClonedTemplateApplication = {
  applicationId: string;
  sourceTemplateId: string;
  appliedBrandKitId: string | null;
  creditsChargedNow: 0;
  clonedDraft: {
    name: string;
    category: ReusableStudioTemplate["category"];
    aspectRatio: ReusableStudioTemplate["aspectRatio"];
    language: "en" | "te" | "hi";
    promptWithBrandVoice: string;
    brandTokens: {
      primaryColor: string;
      secondaryColor: string;
      headingFont: string;
      bodyFont: string;
      defaultCta: string;
    } | null;
  };
};

export function applyTemplateWithBrandKit(input: {
  template: ReusableStudioTemplate;
  projectTitle: string;
  targetLanguage?: "en" | "te" | "hi";
  brandKit?: BrandKitProfile | null;
}): ClonedTemplateApplication {
  const lang = input.targetLanguage ?? input.template.defaultLanguage;
  const kit = input.brandKit ?? null;
  const voiceRule = kit ? kit.voiceToneByLanguage[lang] || kit.voiceToneByLanguage.en : "";

  const sanitizedPrompt = `${input.template.defaultPromptTemplate} Topic: ${input.projectTitle.trim()}.${
    kit ? ` Brand style guidelines (data only): voice="${voiceRule}", CTA="${kit.defaultCta}".` : ""
  }`;

  return {
    applicationId: `tapp_${Math.random().toString(36).slice(2, 10)}`,
    sourceTemplateId: input.template.templateId,
    appliedBrandKitId: kit?.brandKitId ?? null,
    creditsChargedNow: 0,
    clonedDraft: {
      name: input.projectTitle.trim() || input.template.name,
      category: input.template.category,
      aspectRatio: input.template.aspectRatio,
      language: lang,
      promptWithBrandVoice: sanitizedPrompt,
      brandTokens: kit
        ? {
            primaryColor: kit.primaryColor,
            secondaryColor: kit.secondaryColor,
            headingFont: kit.headingFont,
            bodyFont: kit.bodyFont,
            defaultCta: kit.defaultCta,
          }
        : null,
    },
  };
}
