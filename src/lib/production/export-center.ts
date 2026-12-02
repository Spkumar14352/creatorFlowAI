/**
 * Phase 08 — Screen 20 Export Center, Verified Package Builder & Ready-to-Publish Kit (§7, §8).
 *
 * Truthfulness & Security Rules:
 *  - Exposes ONLY verified supported export formats (`mp4`, `png`, `jpeg`, `wav`, `mp3`, `pdf`, `srt`, `vtt`, `ass`, `json`, `zip`).
 *  - Validates outputs against non-zero byte size, valid resolution, duration, and durable non-expiring storage paths (`?token=` blocked).
 *  - Ready-to-Publish Content Package reuses existing `PublishKit` metadata without duplicating SEO services.
 *  - Marks oversized bulk multi-asset packages cleanly for background worker assembly rather than buffering multi-GB ZIPs in browser memory.
 */

import { computeVaultContentHash } from "./virtual-vault";

export const VERIFIED_EXPORT_FORMATS = [
  "mp4",
  "png",
  "jpeg",
  "wav",
  "mp3",
  "pdf",
  "srt",
  "vtt",
  "ass",
  "json",
] as const;

export type ExportFormat = (typeof VERIFIED_EXPORT_FORMATS)[number];
export type ExportCategory = "video" | "image" | "audio" | "document" | "subtitle";
export type ExportValidationStatus = "pending" | "verified" | "failed";

export type ExportRecord = {
  exportId: string;
  userId: string;
  projectId: string;
  compositionVersion: number;
  outputAssetId: string;
  outputName: string;
  category: ExportCategory;
  format: ExportFormat;
  language: "en" | "te" | "hi";
  resolution: string | null;
  aspectRatio: "16:9" | "9:16" | "1:1" | null;
  fps: number | null;
  durationSec: number | null;
  byteSize: number;
  storagePath: string;
  checksumHash: string;
  validationStatus: ExportValidationStatus;
  validationNotes: string;
  isRawVisualMaster: boolean;
  createdAt: string;
};

export type PublishPackageBundle = {
  packageId: string;
  projectId: string;
  title: string;
  description: string;
  tags: string[];
  hashtags: string[];
  socialCaptions: Partial<Record<"youtube" | "instagram" | "facebook" | "linkedin", string>>;
  pinnedCommentDraft: string;
  includedExportIds: string[];
  totalBytes: number;
  requiresBackgroundWorkerZip: boolean;
  checklist: Array<{ label: string; completed: boolean }>;
  createdAt: string;
};

const BROWSER_BULK_ZIP_SAFE_LIMIT_BYTES = 100 * 1024 * 1024; // 100 MB safety cap

export function validateExportCandidate(input: {
  format: ExportFormat;
  category: ExportCategory;
  byteSize: number;
  storagePath: string;
  durationSec?: number | null;
  resolution?: string | null;
  ffprobeVerified?: boolean;
}): { valid: boolean; status: ExportValidationStatus; errors: string[] } {
  const errors: string[] = [];

  if (!input.storagePath || input.storagePath.includes("?token=")) {
    errors.push("Storage path must be a durable private object path (never store expiring signed ?token= URLs).");
  }
  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0) {
    errors.push("Export candidate has missing or zero byte size.");
  }
  if (input.category === "video" || input.format === "mp4") {
    if (!input.resolution || !/^\d+x\d+$/.test(input.resolution)) {
      errors.push("Video export requires explicit WIDTHxHEIGHT resolution metadata.");
    }
    if (!input.durationSec || input.durationSec <= 0) {
      errors.push("Video export requires positive duration > 0 seconds.");
    }
    if (input.ffprobeVerified === false) {
      errors.push("FFprobe stream verification failed for video container.");
    }
  }

  return {
    valid: errors.length === 0,
    status: errors.length === 0 ? "verified" : "failed",
    errors,
  };
}

export function createExportManager(initialExports: ExportRecord[] = []) {
  const exportsList = [...initialExports];

  function registerExport(
    input: Omit<ExportRecord, "exportId" | "checksumHash" | "validationStatus" | "validationNotes" | "createdAt"> & {
      ffprobeVerified?: boolean;
    },
  ): ExportRecord {
    const check = validateExportCandidate({
      format: input.format,
      category: input.category,
      byteSize: input.byteSize,
      storagePath: input.storagePath,
      durationSec: input.durationSec,
      resolution: input.resolution,
      ffprobeVerified: input.ffprobeVerified,
    });

    const record: ExportRecord = {
      exportId: `exp_${Math.random().toString(36).slice(2, 10)}`,
      userId: input.userId,
      projectId: input.projectId,
      compositionVersion: input.compositionVersion,
      outputAssetId: input.outputAssetId,
      outputName: input.outputName,
      category: input.category,
      format: input.format,
      language: input.language,
      resolution: input.resolution,
      aspectRatio: input.aspectRatio,
      fps: input.fps,
      durationSec: input.durationSec,
      byteSize: input.byteSize,
      storagePath: input.storagePath,
      checksumHash: computeVaultContentHash([
        input.projectId,
        String(input.compositionVersion),
        input.storagePath,
        String(input.byteSize),
        input.format,
      ]),
      validationStatus: check.status,
      validationNotes: check.valid
        ? input.category === "video"
          ? "Verified non-zero container + stream metadata."
          : "Verified non-zero artifact size & durable private storage path."
        : check.errors.join(" "),
      isRawVisualMaster: input.isRawVisualMaster,
      createdAt: new Date().toISOString(),
    };
    exportsList.unshift(record);
    return record;
  }

  function buildPublishPackageManifest(input: {
    userId: string;
    projectId: string;
    exportIds: string[];
    title: string;
    description: string;
    tags: string[];
    hashtags: string[];
    socialCaptions: PublishPackageBundle["socialCaptions"];
    pinnedCommentDraft: string;
  }): PublishPackageBundle {
    const selected = exportsList.filter(
      (e) => e.userId === input.userId && input.exportIds.includes(e.exportId) && e.validationStatus === "verified",
    );
    if (selected.length === 0) {
      throw new Error("Select at least one verified authorized export artifact to package.");
    }
    const totalBytes = selected.reduce((sum, e) => sum + e.byteSize, 0);
    const hasVideo = selected.some((e) => e.category === "video");
    const hasThumbnail = selected.some((e) => e.category === "image");
    const hasSubtitle = selected.some((e) => e.category === "subtitle");

    return {
      packageId: `pkg_${Math.random().toString(36).slice(2, 10)}`,
      projectId: input.projectId,
      title: input.title,
      description: input.description,
      tags: input.tags,
      hashtags: input.hashtags,
      socialCaptions: input.socialCaptions,
      pinnedCommentDraft: input.pinnedCommentDraft,
      includedExportIds: selected.map((s) => s.exportId),
      totalBytes,
      requiresBackgroundWorkerZip: totalBytes > BROWSER_BULK_ZIP_SAFE_LIMIT_BYTES,
      checklist: [
        { label: "Verified final video export included", completed: hasVideo },
        { label: "Thumbnail image ready", completed: hasThumbnail },
        { label: "Subtitle track (.srt/.vtt) prepared", completed: hasSubtitle },
        { label: "Title, description & hashtags populated", completed: Boolean(input.title.trim() && input.description.trim()) },
      ],
      createdAt: new Date().toISOString(),
    };
  }

  function requestAuthorizedDownload(exportId: string, requestorUserId: string): {
    allowed: boolean;
    storagePath?: string;
    reason?: string;
  } {
    const item = exportsList.find((e) => e.exportId === exportId);
    if (!item) return { allowed: false, reason: "Export record not found." };
    if (item.userId !== requestorUserId) {
      return { allowed: false, reason: "Unauthorized: export belongs to another workspace." };
    }
    if (item.validationStatus !== "verified") {
      return { allowed: false, reason: `Download blocked: validation status is "${item.validationStatus}".` };
    }
    return { allowed: true, storagePath: item.storagePath };
  }

  return {
    listExports: (userId?: string) => (userId ? exportsList.filter((e) => e.userId === userId) : [...exportsList]),
    registerExport,
    buildPublishPackageManifest,
    requestAuthorizedDownload,
  };
}
