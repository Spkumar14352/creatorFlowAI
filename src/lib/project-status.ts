/** How each project status reads to the user, with theme-safe badge colours. */
export const PROJECT_STATUS_BADGE: Record<string, { label: string; short: string; cls: string }> = {
  draft: {
    label: "Draft — waiting for you",
    short: "Draft",
    cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25",
  },
  generating: {
    label: "Generating…",
    short: "Generating",
    cls: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/25",
  },
  rendering: {
    label: "Rendering…",
    short: "Rendering",
    cls: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/25",
  },
  editing: {
    label: "Editing",
    short: "Editing",
    cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/25",
  },
  review_required: {
    label: "Review required",
    short: "Review",
    cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25",
  },
  approved: {
    label: "Approved",
    short: "Approved",
    cls: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/25",
  },
  scheduled: {
    label: "Scheduled",
    short: "Scheduled",
    cls: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25",
  },
  published: {
    label: "Published",
    short: "Published",
    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
  },
  generated: {
    label: "Ready",
    short: "Ready",
    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
  },
  completed: {
    label: "Ready",
    short: "Ready",
    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
  },
  fallback_ready: {
    label: "Ready",
    short: "Ready",
    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25",
  },
  failed: {
    label: "Failed — credits refunded",
    short: "Failed",
    cls: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25",
  },
};

/** Plain names for project content types. */
export const PROJECT_TYPE_LABEL: Record<string, string> = {
  long_video: "Video",
  short_reel: "Short / Reel",
  documentary: "Documentary",
  talking_object: "Video",
  product_promo: "Product promo",
  promo_video: "Business promo",
  ugc: "UGC video",
  ai_image: "Image",
  carousel: "Carousel",
  thumbnail: "Thumbnail",
  caption_only: "Captions",
  seo_pack: "SEO package",
  linkedin_post: "LinkedIn post",
};
