/**
 * Shared project draft & workspace helpers for Screens 02, 03, and 04.
 *
 * - Reuses Supabase `public.projects` and `src/lib/local-store.ts`.
 * - Stores non-schema workspace attributes (`folder`, `favorite`, `archived`,
 *   `production_mode`, `provider_mode`, `ai_model`, `narration_style`,
 *   `reference_images`, `draft_script`, `production_plan`) inside `projects.metadata`
 *   so zero database migrations are required.
 * - Provides a clearly labeled local-draft fallback (`cf:local-projects`) if
 *   Supabase is unreachable or in offline mock verification.
 */
import { supabase } from "@/integrations/supabase/client";
import { saveOutput, getOutput } from "@/lib/local-store";
import type { Database, Json } from "@/integrations/supabase/types";

export type ProjectMetadata = {
  folder?: string;
  favorite?: boolean;
  archived?: boolean;
  production_mode?: "automatic" | "manual";
  provider_mode?: "native" | "hybrid" | "premium";
  quality_strategy?: "economy" | "hybrid_pro" | "full_cinematic";
  ai_model?: string;
  narration_style?: string;
  voice_language?: string;
  draft_script?: string;
  reference_images?: Array<{ name: string; dataUrl: string }>;
  production_plan?: Record<string, unknown>;
  documentary_state?: Record<string, unknown>;
  created_via?: "screen02" | "screen04_assistant" | "legacy";
  is_mock_draft?: boolean;
};

export type WorkspaceProject = {
  id: string;
  user_id: string;
  title: string;
  project_name: string | null;
  topic: string | null;
  content_type: string | null;
  status: string | null;
  platform: string | null;
  style: string | null;
  language: string | null;
  audience: string | null;
  brand: string | null;
  aspect_ratio: string | null;
  duration_sec: number | null;
  voice: string | null;
  music: string | null;
  tone: string | null;
  thumbnail_url: string | null;
  cover_image_url: string | null;
  poster_url: string | null;
  metadata: ProjectMetadata;
  created_at: string;
  updated_at: string;
  _localOnly?: boolean;
};

const LOCAL_PROJECTS_KEY = "cf:local-projects";

export const DEFAULT_FOLDERS = [
  "YouTube",
  "Documentaries",
  "Shorts & Reels",
  "AI Tools",
  "Product Promos",
  "Carousels & Images",
  "Client Projects",
] as const;

export function suggestFolderForType(contentType: string | null | undefined, platform?: string | null): string {
  const ct = (contentType ?? "").toLowerCase();
  if (ct === "documentary") return "Documentaries";
  if (ct === "short_reel") return "Shorts & Reels";
  if (ct === "product_promo" || ct === "promo_video") return "Product Promos";
  if (ct === "carousel" || ct === "ai_image" || ct === "thumbnail") return "Carousels & Images";
  if ((platform ?? "").toLowerCase() === "youtube" || ct === "long_video") return "YouTube";
  return "AI Tools";
}

function readLocalProjects(userId: string): WorkspaceProject[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${LOCAL_PROJECTS_KEY}:${userId}`);
    return raw ? (JSON.parse(raw) as WorkspaceProject[]) : [];
  } catch {
    return [];
  }
}

function writeLocalProjects(userId: string, rows: WorkspaceProject[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${LOCAL_PROJECTS_KEY}:${userId}`, JSON.stringify(rows));
  } catch {
    /* storage quota or disabled */
  }
}

export function parseMeta(raw: unknown): ProjectMetadata {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as ProjectMetadata;
}

export async function listWorkspaceProjects(userId: string): Promise<WorkspaceProject[]> {
  const local = readLocalProjects(userId);
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(200);

  if (error) {
    console.warn("[workspace] supabase list failed, falling back to local drafts", error.message);
    return local;
  }

  const remote: WorkspaceProject[] = (data ?? []).map((row) => ({
    ...row,
    metadata: parseMeta(row.metadata),
  }));

  const remoteIds = new Set(remote.map((r) => r.id));
  const merged = [...remote, ...local.filter((l) => !remoteIds.has(l.id))];
  merged.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  return merged;
}

export type CreateDraftInput = {
  userId: string;
  title: string;
  topic: string;
  contentType: string;
  audience?: string;
  platform?: string;
  language?: string;
  durationSec?: number;
  aspectRatio?: string;
  style?: string;
  tone?: string;
  voice?: string;
  music?: string;
  brand?: string | null;
  script?: string;
  folder?: string;
  metadata?: ProjectMetadata;
  status?: "draft" | "editing";
};

/**
 * Create a project draft safely without deducting credits or calling paid APIs.
 */
export async function createProjectDraft(input: CreateDraftInput): Promise<WorkspaceProject> {
  const now = new Date().toISOString();
  const folder = input.folder || suggestFolderForType(input.contentType, input.platform);
  const meta: ProjectMetadata = {
    folder,
    favorite: false,
    archived: false,
    ...(input.script?.trim() ? { draft_script: input.script.trim() } : {}),
    ...(input.metadata ?? {}),
  };

  const insertPayload = {
    user_id: input.userId,
    title: input.title.trim() || "Untitled Project",
    project_name: input.title.trim() || "Untitled Project",
    topic: input.topic.trim(),
    content_type: input.contentType,
    audience: input.audience?.trim() || null,
    platform: input.platform || "youtube",
    language: input.language || "English",
    duration_sec: input.durationSec ?? null,
    aspect_ratio: input.aspectRatio || "16:9",
    style: input.style || "cinematic",
    tone: input.tone || "Educational",
    voice: input.voice || "energetic_creator",
    music: input.music || "Cinematic",
    brand: input.brand || null,
    status: input.status ?? "draft",
    metadata: meta as unknown as Json,
  };

  const { data, error } = await supabase
    .from("projects")
    .insert(insertPayload)
    .select("*")
    .single();

  if (!error && data) {
    if (input.script?.trim()) {
      await saveOutput(data.id, {
        title: data.title,
        hook: input.script.split("\n")[0] ?? "",
        script: input.script.trim(),
        captions: "",
        hashtags: [],
        scenes: [],
        image_prompts: [],
        thumbnail_ideas: [],
      }).catch(() => undefined);
    }
    return { ...data, metadata: parseMeta(data.metadata) };
  }

  // Fallback to clearly labeled local storage if DB insert fails (e.g. offline test)
  const localId = `local-${crypto.randomUUID()}`;
  const localRow: WorkspaceProject = {
    id: localId,
    user_id: input.userId,
    title: insertPayload.title,
    project_name: insertPayload.project_name,
    topic: insertPayload.topic,
    content_type: insertPayload.content_type,
    status: insertPayload.status,
    platform: insertPayload.platform,
    style: insertPayload.style,
    language: insertPayload.language,
    audience: insertPayload.audience,
    brand: insertPayload.brand,
    aspect_ratio: insertPayload.aspect_ratio,
    duration_sec: insertPayload.duration_sec,
    voice: insertPayload.voice,
    music: insertPayload.music,
    tone: insertPayload.tone,
    thumbnail_url: null,
    cover_image_url: null,
    poster_url: null,
    metadata: { ...meta, is_mock_draft: true },
    created_at: now,
    updated_at: now,
    _localOnly: true,
  };
  const existing = readLocalProjects(input.userId);
  writeLocalProjects(input.userId, [localRow, ...existing]);
  if (input.script?.trim()) {
    await saveOutput(localId, {
      title: localRow.title,
      hook: input.script.split("\n")[0] ?? "",
      script: input.script.trim(),
      captions: "",
      hashtags: [],
      scenes: [],
      image_prompts: [],
      thumbnail_ideas: [],
    }).catch(() => undefined);
  }
  return localRow;
}

export async function updateProjectMetaAndFields(
  project: WorkspaceProject,
  updates: { title?: string; status?: string; brand?: string | null; metadataPatch?: Partial<ProjectMetadata> },
): Promise<WorkspaceProject> {
  const nextMeta: ProjectMetadata = { ...project.metadata, ...(updates.metadataPatch ?? {}) };
  const now = new Date().toISOString();

  if (project._localOnly) {
    const updated: WorkspaceProject = {
      ...project,
      ...(updates.title !== undefined ? { title: updates.title, project_name: updates.title } : {}),
      ...(updates.status !== undefined ? { status: updates.status } : {}),
      ...(updates.brand !== undefined ? { brand: updates.brand } : {}),
      metadata: nextMeta,
      updated_at: now,
    };
    const all = readLocalProjects(project.user_id).map((p) => (p.id === project.id ? updated : p));
    writeLocalProjects(project.user_id, all);
    return updated;
  }

  const patch: Database["public"]["Tables"]["projects"]["Update"] = {
    metadata: nextMeta as unknown as Json,
    updated_at: now,
  };
  if (updates.title !== undefined) {
    patch.title = updates.title;
    patch.project_name = updates.title;
  }
  if (updates.status !== undefined) patch.status = updates.status;
  if (updates.brand !== undefined) patch.brand = updates.brand;

  const { data, error } = await supabase
    .from("projects")
    .update(patch)
    .eq("id", project.id)
    .select("*")
    .single();
  if (error) throw error;
  return { ...data, metadata: parseMeta(data.metadata) };
}

export async function duplicateWorkspaceProject(project: WorkspaceProject): Promise<WorkspaceProject> {
  const copyTitle = `${project.title} (Copy)`.slice(0, 100);
  const created = await createProjectDraft({
    userId: project.user_id,
    title: copyTitle,
    topic: project.topic ?? copyTitle,
    contentType: project.content_type ?? "long_video",
    audience: project.audience ?? undefined,
    platform: project.platform ?? undefined,
    language: project.language ?? undefined,
    durationSec: project.duration_sec ?? undefined,
    aspectRatio: project.aspect_ratio ?? undefined,
    style: project.style ?? undefined,
    tone: project.tone ?? undefined,
    voice: project.voice ?? undefined,
    music: project.music ?? undefined,
    brand: project.brand,
    folder: project.metadata.folder,
    metadata: {
      ...project.metadata,
      archived: false,
      favorite: false,
    },
    status: "draft",
  });

  const existingOutput = await getOutput(project.id).catch(() => null);
  if (existingOutput) {
    await saveOutput(created.id, {
      ...existingOutput,
      title: copyTitle,
    }).catch(() => undefined);
  }
  return created;
}

export function deleteLocalWorkspaceProject(userId: string, projectId: string) {
  const all = readLocalProjects(userId).filter((p) => p.id !== projectId);
  writeLocalProjects(userId, all);
}
