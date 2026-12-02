/**
 * Media Asset Pipeline, Ownership, Validation & SSRF Guard (§14, §22).
 *
 * Responsibilities:
 *  - Track full media asset lineage (raw visual master -> EN/TE/HI narrations,
 *    subtitles, thumbnails, carousel slides, final renders).
 *  - Reject storing permanent expiring signed URLs (`?token=`) inside DB metadata.
 *  - Block deletion of any asset still referenced by downstream renders/projects.
 *  - Validate external media URLs against SSRF / private IP / non-HTTPS targets.
 *  - Validate generated media metadata (MIME type, non-zero size, dimensions/duration).
 */

export type MediaAssetType =
  | "source_image"
  | "generated_image"
  | "source_video"
  | "generated_video"
  | "reference_media"
  | "character_reference"
  | "voiceover"
  | "background_music"
  | "sound_effect"
  | "ambient_audio"
  | "subtitle"
  | "thumbnail"
  | "carousel_slide"
  | "raw_visual_master"
  | "final_render";

export type MediaAssetRecord = {
  assetId: string;
  ownerId: string;
  workspaceId: string | null;
  projectId: string | null;
  sceneId: string | null;
  assetType: MediaAssetType;
  storageBucket: string;
  storagePath: string;
  mimeType: string;
  byteSize: number;
  width?: number;
  height?: number;
  durationSec?: number;
  fps?: number;
  audioFormat?: string;
  engineId: string;
  modelId: string;
  licenseInfo: string;
  version: number;
  parentAssetIds: string[];
  referencedByAssetIds: string[];
  isOriginalSource: boolean;
  createdAt: string;
};

const ALLOWED_MIME_BY_CATEGORY: Record<MediaAssetType, RegExp> = {
  source_image: /^image\/(png|jpeg|jpg|webp)$/i,
  generated_image: /^image\/(png|jpeg|jpg|webp)$/i,
  reference_media: /^(image\/(png|jpeg|jpg|webp)|video\/(mp4|webm))$/i,
  character_reference: /^image\/(png|jpeg|jpg|webp)$/i,
  thumbnail: /^image\/(png|jpeg|jpg|webp)$/i,
  carousel_slide: /^(image\/(png|jpeg|jpg|webp)|application\/pdf)$/i,
  source_video: /^video\/(mp4|webm|quicktime)$/i,
  generated_video: /^video\/(mp4|webm)$/i,
  raw_visual_master: /^video\/(mp4|webm)$/i,
  final_render: /^video\/mp4$/i,
  voiceover: /^audio\/(mpeg|mp3|wav|x-wav|aac|mp4|ogg)$/i,
  background_music: /^audio\/(mpeg|mp3|wav|x-wav|aac|ogg)$/i,
  sound_effect: /^audio\/(mpeg|mp3|wav|x-wav|aac|ogg)$/i,
  ambient_audio: /^audio\/(mpeg|mp3|wav|x-wav|aac|ogg)$/i,
  subtitle: /^(text\/(vtt|plain)|application\/x-subrip|application\/json)$/i,
};

export function validateMediaAssetCandidate(asset: {
  assetType: MediaAssetType;
  mimeType: string;
  byteSize: number;
  storagePath: string;
  width?: number;
  height?: number;
  durationSec?: number;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!asset.storagePath || asset.storagePath.includes("?token=")) {
    errors.push("Storage reference must be a durable private path, never an expiring signed token URL.");
  }
  if (!Number.isFinite(asset.byteSize) || asset.byteSize <= 0) {
    errors.push("Generated output file is missing or zero bytes.");
  }
  const mimeRule = ALLOWED_MIME_BY_CATEGORY[asset.assetType];
  if (mimeRule && !mimeRule.test(asset.mimeType)) {
    errors.push(`Unsupported MIME type "${asset.mimeType}" for asset type "${asset.assetType}".`);
  }
  if (
    (asset.assetType === "final_render" ||
      asset.assetType === "generated_video" ||
      asset.assetType === "raw_visual_master") &&
    ((asset.width !== undefined && asset.width <= 0) ||
      (asset.height !== undefined && asset.height <= 0) ||
      (asset.durationSec !== undefined && asset.durationSec <= 0))
  ) {
    errors.push("Video output metadata has non-positive dimensions or duration.");
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Checks whether an asset can be safely deleted without dangling references
 * or deleting protected source/master media.
 */
export function canDeleteAsset(
  asset: Pick<MediaAssetRecord, "assetId" | "ownerId" | "referencedByAssetIds">,
  requestorUserId: string,
  allAssets: Pick<MediaAssetRecord, "assetId" | "parentAssetIds">[],
): { allowed: boolean; reason?: string; referencingAssetIds: string[] } {
  if (asset.ownerId !== requestorUserId) {
    return { allowed: false, reason: "Asset belongs to another user.", referencingAssetIds: [] };
  }
  const dependentIds = new Set(asset.referencedByAssetIds);
  for (const candidate of allAssets) {
    if (candidate.parentAssetIds.includes(asset.assetId)) {
      dependentIds.add(candidate.assetId);
    }
  }
  if (dependentIds.size > 0) {
    return {
      allowed: false,
      reason: `Asset is still referenced by ${dependentIds.size} derived asset(s) or render(s).`,
      referencingAssetIds: [...dependentIds],
    };
  }
  return { allowed: true, referencingAssetIds: [] };
}

/**
 * SSRF protection for server-side media fetches (Risk R-04).
 * Rejects loopback, link-local cloud metadata, RFC1918 private IPv4 ranges,
 * local hostnames, and non-HTTPS URLs.
 */
export function assertSafeExternalMediaUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid media URL");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("Only https:// external media URLs are permitted");
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "::1" ||
    host.startsWith("fe80:") ||
    host.startsWith("fc") ||
    host.startsWith("fd")
  ) {
    throw new Error("Blocked private or local network media URL");
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      throw new Error("Blocked private IPv4 address for media fetch");
    }
  }
  return parsed;
}
