/**
 * Phase 07 — Screen 17 Unified Media Library (DAM) Manager (§16, §22).
 *
 * Reuses `canDeleteAsset` and `MediaAssetRecord` from Phase 03 `./media-assets`.
 * Adds:
 *  - Multi-category filtering across images, videos, raw visual masters, final renders,
 *    audio, voiceovers, music, subtitles, thumbnails, carousels, brand assets, characters, documents.
 *  - Folder & project organization, content-hash duplicate detection, storage quota math,
 *    and reference-protected deletion across downstream projects, series episodes, brand kits, and templates.
 */

import { canDeleteAsset, type MediaAssetRecord, type MediaAssetType } from "./media-assets";

export type ExtendedDamCategory =
  | MediaAssetType
  | "document"
  | "brand_logo"
  | "brand_watermark"
  | "template_preview";

export type DamAssetItem = MediaAssetRecord & {
  title: string;
  folderName: string;
  tags: string[];
  favorite: boolean;
  contentHash: string;
  damCategory: ExtendedDamCategory;
  usedInSeriesIds: string[];
  usedInBrandKitIds: string[];
  usedInTemplateIds: string[];
  deletedAt: string | null;
};

export type StorageQuotaSummary = {
  usedBytes: number;
  quotaBytes: number;
  percentUsed: number;
  assetCount: number;
  byCategory: Record<string, { count: number; bytes: number }>;
};

export function createDamManager(initialAssets: DamAssetItem[] = [], quotaBytes = 50 * 1024 * 1024 * 1024) {
  const items = [...initialAssets];

  function addAsset(input: Omit<DamAssetItem, "deletedAt">): {
    duplicateOf: string | null;
    asset: DamAssetItem;
  } {
    const dup = items.find(
      (a) => a.ownerId === input.ownerId && !a.deletedAt && a.contentHash === input.contentHash,
    );
    if (dup) {
      return { duplicateOf: dup.assetId, asset: dup };
    }
    const created: DamAssetItem = { ...input, deletedAt: null };
    items.unshift(created);
    return { duplicateOf: null, asset: created };
  }

  function listAssets(ownerId: string, filters?: {
    query?: string;
    category?: ExtendedDamCategory | "all";
    folderName?: string;
    tag?: string;
    projectId?: string;
    favoritesOnly?: boolean;
    includeDeleted?: boolean;
  }): DamAssetItem[] {
    const q = filters?.query?.trim().toLowerCase() ?? "";
    return items.filter((a) => {
      if (a.ownerId !== ownerId) return false;
      if (!filters?.includeDeleted && a.deletedAt) return false;
      if (filters?.category && filters.category !== "all" && a.damCategory !== filters.category) return false;
      if (filters?.folderName && filters.folderName !== "All Folders" && a.folderName !== filters.folderName) return false;
      if (filters?.projectId && a.projectId !== filters.projectId) return false;
      if (filters?.favoritesOnly && !a.favorite) return false;
      if (filters?.tag && !a.tags.includes(filters.tag.toLowerCase())) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.folderName.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q)) ||
        a.mimeType.toLowerCase().includes(q)
      );
    });
  }

  function attemptDeleteAsset(assetId: string, requestorUserId: string): {
    deleted: boolean;
    reason?: string;
    blockingReferences: string[];
  } {
    const target = items.find((a) => a.assetId === assetId);
    if (!target) {
      return { deleted: false, reason: "Asset not found.", blockingReferences: [] };
    }
    const baseCheck = canDeleteAsset(target, requestorUserId, items.filter((i) => !i.deletedAt));
    if (!baseCheck.allowed) {
      return {
        deleted: false,
        reason: baseCheck.reason,
        blockingReferences: baseCheck.referencingAssetIds,
      };
    }
    const externalRefs = [
      ...target.usedInSeriesIds.map((id) => `series:${id}`),
      ...target.usedInBrandKitIds.map((id) => `brand_kit:${id}`),
      ...target.usedInTemplateIds.map((id) => `template:${id}`),
    ];
    if (externalRefs.length > 0) {
      return {
        deleted: false,
        reason: `Asset is actively referenced by ${externalRefs.length} series, brand kit, or template record(s).`,
        blockingReferences: externalRefs,
      };
    }
    target.deletedAt = new Date().toISOString();
    return { deleted: true, blockingReferences: [] };
  }

  function getQuotaSummary(ownerId: string): StorageQuotaSummary {
    const active = items.filter((a) => a.ownerId === ownerId && !a.deletedAt);
    const byCategory: Record<string, { count: number; bytes: number }> = {};
    let usedBytes = 0;
    for (const item of active) {
      usedBytes += Math.max(0, item.byteSize);
      const prev = byCategory[item.damCategory] ?? { count: 0, bytes: 0 };
      byCategory[item.damCategory] = {
        count: prev.count + 1,
        bytes: prev.bytes + Math.max(0, item.byteSize),
      };
    }
    return {
      usedBytes,
      quotaBytes,
      percentUsed: quotaBytes > 0 ? Math.min(100, Math.round((usedBytes / quotaBytes) * 1000) / 10) : 0,
      assetCount: active.length,
      byCategory,
    };
  }

  return {
    addAsset,
    listAssets,
    attemptDeleteAsset,
    getQuotaSummary,
  };
}
