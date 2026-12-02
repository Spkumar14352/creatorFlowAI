/**
 * Phase 07 — Virtual Vault: Personal Content Knowledge Library (§15, §20, Scenario B).
 *
 * Security & Honesty Rules:
 *  - Reuses `assertSafeExternalMediaUrl` against SSRF / loopback / RFC1918 targets.
 *  - Public GitHub repositories store inspected metadata ONLY — NEVER executes `git clone`,
 *    NEVER executes repo scripts, and strips prompt-injection patterns from external README text.
 *  - Content-hash deduplication prevents duplicate resource saves for the same normalized URL or payload.
 *  - Converts any N resources (e.g. 10 curated tools/articles/repos) into an N-episode structured Content Series plan.
 */

import { assertSafeExternalMediaUrl } from "./media-assets";

export type VaultResourceType =
  | "web_url"
  | "ai_tool"
  | "github_repo"
  | "pdf_document"
  | "note"
  | "prompt_template"
  | "research_brief"
  | "script_snippet"
  | "brand_reference"
  | "media_reference";

export type VaultTrustLabel = "user_authored" | "unverified_external" | "metadata_inspected";

export type GitHubRepoMetadata = {
  owner: string;
  repo: string;
  canonicalUrl: string;
  description: string;
  topics: string[];
  licenseHint: string;
  executedLocally: false;
  clonedLocally: false;
};

export type VaultCollection = {
  collectionId: string;
  userId: string;
  name: string;
  description: string;
  tags: string[];
  color: string;
  createdAt: string;
};

export type VaultResource = {
  resourceId: string;
  userId: string;
  collectionId: string | null;
  type: VaultResourceType;
  title: string;
  url: string | null;
  sourceDomain: string | null;
  repoMetadata?: GitHubRepoMetadata;
  summary: string;
  notes: string;
  language: "en" | "te" | "hi";
  tags: string[];
  contentHash: string;
  trustLabel: VaultTrustLabel;
  isFavorite: boolean;
  usedInSeriesIds: string[];
  createdAt: string;
  updatedAt: string;
};

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/gi,
  /system\s*:\s*you\s+are\s+now/gi,
  /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
  /\$\([^)]+\)/g,
  /`[^`]*rm\s+-rf[^`]*`/gi,
];

/**
 * Sanitizes untrusted external descriptions/README snippets before storing or
 * feeding them into downstream script/summary generators as plain data.
 */
export function sanitizeExternalVaultText(raw: string, maxLen = 1200): string {
  let clean = raw.replace(/\r\n/g, "\n").trim();
  for (const rx of PROMPT_INJECTION_PATTERNS) {
    clean = clean.replace(rx, "[FILTERED_UNTRUSTED_DIRECTIVE]");
  }
  return clean.slice(0, maxLen);
}

export function computeVaultContentHash(parts: Array<string | null | undefined>): string {
  const normalized = parts
    .map((p) => (p ?? "").trim().toLowerCase().replace(/\s+/g, " "))
    .join("|");
  let h1 = 2166136261;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 ^= ch + ((i + 1) << 3);
    h2 = Math.imul(h2, 16777619);
  }
  return `vh_${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

export function parseSafeGitHubRepoUrl(rawUrl: string): GitHubRepoMetadata {
  const parsed = assertSafeExternalMediaUrl(rawUrl);
  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") {
    throw new Error("Only public https://github.com/<owner>/<repo> URLs are supported for GitHub repo inspection.");
  }
  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2) {
    throw new Error("GitHub URL must include both owner and repository name.");
  }
  const owner = segments[0].replace(/[^\w.-]/g, "");
  const repo = segments[1].replace(/\.git$/i, "").replace(/[^\w.-]/g, "");
  if (!owner || !repo) {
    throw new Error("Invalid GitHub repository owner or name.");
  }
  return {
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
    description: `Public repository ${owner}/${repo} registered via safe URL metadata parser (not cloned or executed).`,
    topics: [],
    licenseHint: "Verify repository LICENSE file directly on GitHub before commercial redistribution",
    executedLocally: false,
    clonedLocally: false,
  };
}

export function createVaultStore(initialResources: VaultResource[] = [], initialCollections: VaultCollection[] = []) {
  const resources = [...initialResources];
  const collections = [...initialCollections];

  function createCollection(input: {
    userId: string;
    name: string;
    description?: string;
    tags?: string[];
    color?: string;
  }): VaultCollection {
    if (!input.name.trim()) throw new Error("Collection name is required.");
    const col: VaultCollection = {
      collectionId: `vcol_${Math.random().toString(36).slice(2, 10)}`,
      userId: input.userId,
      name: input.name.trim(),
      description: input.description?.trim() ?? "",
      tags: input.tags ?? [],
      color: input.color ?? "#7C3AED",
      createdAt: new Date().toISOString(),
    };
    collections.push(col);
    return col;
  }

  function addResource(input: {
    userId: string;
    collectionId?: string | null;
    type: VaultResourceType;
    title: string;
    url?: string | null;
    summary?: string;
    notes?: string;
    language?: "en" | "te" | "hi";
    tags?: string[];
  }): { created: boolean; duplicateOf?: string; resource: VaultResource } {
    if (!input.title.trim()) throw new Error("Resource title is required.");

    let canonicalUrl: string | null = null;
    let sourceDomain: string | null = null;
    let repoMetadata: GitHubRepoMetadata | undefined;
    let trustLabel: VaultTrustLabel = "user_authored";

    if (input.url && input.url.trim()) {
      const safeUrl = assertSafeExternalMediaUrl(input.url.trim());
      canonicalUrl = safeUrl.toString().replace(/\/+$/, "");
      sourceDomain = safeUrl.hostname.toLowerCase();
      trustLabel = "unverified_external";

      if (input.type === "github_repo" || sourceDomain === "github.com" || sourceDomain === "www.github.com") {
        repoMetadata = parseSafeGitHubRepoUrl(canonicalUrl);
        canonicalUrl = repoMetadata.canonicalUrl;
        trustLabel = "metadata_inspected";
      }
    }

    const sanitizedSummary = sanitizeExternalVaultText(
      input.summary?.trim() || repoMetadata?.description || input.notes?.trim() || input.title,
    );
    const sanitizedNotes = sanitizeExternalVaultText(input.notes?.trim() || "", 2000);
    const contentHash = computeVaultContentHash([
      input.userId,
      canonicalUrl ?? input.type,
      canonicalUrl ? "" : input.title,
      canonicalUrl ? "" : sanitizedNotes,
    ]);

    const existing = resources.find((r) => r.userId === input.userId && r.contentHash === contentHash);
    if (existing) {
      return { created: false, duplicateOf: existing.resourceId, resource: existing };
    }

    const now = new Date().toISOString();
    const record: VaultResource = {
      resourceId: `vres_${Math.random().toString(36).slice(2, 10)}`,
      userId: input.userId,
      collectionId: input.collectionId ?? null,
      type: input.type,
      title: input.title.trim().slice(0, 180),
      url: canonicalUrl,
      sourceDomain,
      repoMetadata,
      summary: sanitizedSummary,
      notes: sanitizedNotes,
      language: input.language ?? "en",
      tags: Array.from(new Set((input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean))),
      contentHash,
      trustLabel,
      isFavorite: false,
      usedInSeriesIds: [],
      createdAt: now,
      updatedAt: now,
    };

    resources.unshift(record);
    return { created: true, resource: record };
  }

  function searchResources(userId: string, opts?: {
    query?: string;
    type?: VaultResourceType | "all";
    collectionId?: string | null;
    tag?: string;
    favoritesOnly?: boolean;
  }): VaultResource[] {
    const q = opts?.query?.trim().toLowerCase() ?? "";
    return resources.filter((r) => {
      if (r.userId !== userId) return false;
      if (opts?.type && opts.type !== "all" && r.type !== opts.type) return false;
      if (opts?.collectionId && r.collectionId !== opts.collectionId) return false;
      if (opts?.favoritesOnly && !r.isFavorite) return false;
      if (opts?.tag && !r.tags.includes(opts.tag.toLowerCase())) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q) ||
        r.tags.some((t) => t.includes(q)) ||
        (r.sourceDomain?.includes(q) ?? false)
      );
    });
  }

  function planSeriesFromCollection(input: {
    userId: string;
    collectionId?: string;
    resourceIds?: string[];
    seriesTitle: string;
    language: "en" | "te" | "hi";
    platform: string;
    maxEpisodes?: number;
  }): {
    seriesTitle: string;
    language: "en" | "te" | "hi";
    platform: string;
    episodeOutlines: Array<{
      episodeNumber: number;
      resourceId: string;
      episodeTitle: string;
      hookIdea: string;
      sourceUrl: string | null;
      trustLabel: VaultTrustLabel;
    }>;
  } {
    const picked = resources.filter((r) => {
      if (r.userId !== input.userId) return false;
      if (input.resourceIds?.length) return input.resourceIds.includes(r.resourceId);
      if (input.collectionId) return r.collectionId === input.collectionId;
      return false;
    });
    const limit = Math.max(1, Math.min(30, input.maxEpisodes ?? picked.length));
    const slice = picked.slice(0, limit);
    if (slice.length === 0) {
      throw new Error("No Vault resources selected for series generation.");
    }

    const prefix =
      input.language === "te"
        ? "ఎపిసోడ్"
        : input.language === "hi"
          ? "एपिसोड"
          : "Episode";

    return {
      seriesTitle: input.seriesTitle,
      language: input.language,
      platform: input.platform,
      episodeOutlines: slice.map((res, idx) => ({
        episodeNumber: idx + 1,
        resourceId: res.resourceId,
        episodeTitle: `${prefix} ${idx + 1}: ${res.title}`,
        hookIdea:
          input.language === "te"
            ? `${res.title} — మీ క్రియేటర్ వర్క్‌ఫ్లోలో దీన్ని ఎలా ఉపయోగించాలి?`
            : input.language === "hi"
              ? `${res.title} — अपने क्रिएटर वर्कफ़्लो में इसका उपयोग कैसे करें?`
              : `How ${res.title} fits into a real creator production workflow`,
        sourceUrl: res.url,
        trustLabel: res.trustLabel,
      })),
    };
  }

  return {
    listResources: (userId: string) => resources.filter((r) => r.userId === userId),
    listCollections: (userId: string) => collections.filter((c) => c.userId === userId),
    createCollection,
    addResource,
    searchResources,
    planSeriesFromCollection,
  };
}
