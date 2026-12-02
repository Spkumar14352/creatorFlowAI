/**
 * Shared Studio Persistence & Cross-Project Asset Adapter (Screens 05–11).
 *
 * Reads/writes studio metadata on the shared `projects` record (preserving
 * `projects.metadata` without duplicating project tables or losing legacy
 * fields like `render_path`, `currentBlueprint`, `folder`, `favorite`).
 * Also backs reusable characters into `public.characters` / workspace store.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import {
  createInitialDocumentaryState,
  createInitialScriptDocument,
  convertScriptToStoryboardScenes,
  readWorkspaceRecord,
  writeWorkspaceRecord,
  type DocumentaryProjectState,
  type ScriptDocument,
  type StoryboardScene,
  type StudioCharacter,
  type StudioImageVersion,
} from "./studio-models";
import { listWorkspaceProjects, type WorkspaceProject } from "@/lib/project-workspace";

const CHAR_LS_KEY = "cf:studio:characters:v1";
const IMG_LS_KEY = "cf:studio:images:v1";
const SCRIPT_LS_PREFIX = "cf:studio:script:";
const DOC_LS_PREFIX = "cf:studio:documentary:";
const SB_LS_PREFIX = "cf:studio:storyboard:";

export async function loadProjectScriptDocument(
  projectId: string,
  userId?: string,
  fallbackTitle = "Untitled Script",
  language: "en" | "te" | "hi" = "en",
): Promise<{ doc: ScriptDocument; project: WorkspaceProject | null }> {
  const projects = userId ? await listWorkspaceProjects(userId).catch(() => []) : [];
  const project = projects.find((p) => p.id === projectId) ?? null;

  const metaDoc = (project?.metadata as { script_document?: ScriptDocument } | undefined)?.script_document;
  if (metaDoc?.scenes?.length) {
    return { doc: metaDoc, project };
  }

  const cached = readWorkspaceRecord<ScriptDocument | null>(`${SCRIPT_LS_PREFIX}${projectId}`, null);
  if (cached?.scenes?.length) {
    return { doc: cached, project };
  }

  const docLang: "en" | "te" | "hi" =
    project?.language?.toLowerCase().includes("telugu") || language === "te"
      ? "te"
      : project?.language?.toLowerCase().includes("hindi") || language === "hi"
        ? "hi"
        : "en";

  const initial = createInitialScriptDocument({
    projectId,
    title: project?.title ?? fallbackTitle,
    topic: project?.topic ?? undefined,
    language: docLang,
    userId,
  });
  return { doc: initial, project };
}

export async function saveProjectScriptDocument(
  doc: ScriptDocument,
  project?: WorkspaceProject | null,
): Promise<void> {
  writeWorkspaceRecord(`${SCRIPT_LS_PREFIX}${doc.projectId}`, doc);

  if (project && !project._localOnly) {
    const mergedMeta = {
      ...((project.metadata ?? {}) as Record<string, unknown>),
      script_document: doc,
    };
    await supabase
      .from("projects")
      .update({
        metadata: mergedMeta as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id);
  }
}

export async function loadProjectStoryboard(
  projectId: string,
  userId?: string,
): Promise<{ scenes: StoryboardScene[]; scriptDoc: ScriptDocument; project: WorkspaceProject | null }> {
  const { doc, project } = await loadProjectScriptDocument(projectId, userId);
  const metaScenes = (project?.metadata as { storyboard_scenes?: StoryboardScene[] } | undefined)?.storyboard_scenes;
  if (metaScenes?.length) {
    return { scenes: metaScenes, scriptDoc: doc, project };
  }
  const cached = readWorkspaceRecord<StoryboardScene[] | null>(`${SB_LS_PREFIX}${projectId}`, null);
  if (cached?.length) {
    return { scenes: cached, scriptDoc: doc, project };
  }
  const converted = convertScriptToStoryboardScenes(doc, {
    visualStyle: project?.style ?? "cinematic",
    aspectRatio: (project?.aspect_ratio as "16:9" | "9:16" | "1:1" | "4:5") || "16:9",
  });
  return { scenes: converted, scriptDoc: doc, project };
}

export async function saveProjectStoryboard(
  projectId: string,
  scenes: StoryboardScene[],
  project?: WorkspaceProject | null,
): Promise<void> {
  writeWorkspaceRecord(`${SB_LS_PREFIX}${projectId}`, scenes);
  if (project && !project._localOnly) {
    const mergedMeta = {
      ...((project.metadata ?? {}) as Record<string, unknown>),
      storyboard_scenes: scenes,
    };
    await supabase
      .from("projects")
      .update({
        metadata: mergedMeta as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id);
  }
}

export async function loadDocumentaryState(
  projectId: string,
  userId?: string,
): Promise<{ docState: DocumentaryProjectState; project: WorkspaceProject | null }> {
  const projects = userId ? await listWorkspaceProjects(userId).catch(() => []) : [];
  const project = projects.find((p) => p.id === projectId) ?? null;

  const metaDoc = (project?.metadata as { documentary_state?: DocumentaryProjectState } | undefined)?.documentary_state;
  if (metaDoc?.chapters?.length) {
    return { docState: metaDoc, project };
  }
  const cached = readWorkspaceRecord<DocumentaryProjectState | null>(`${DOC_LS_PREFIX}${projectId}`, null);
  if (cached?.chapters?.length) {
    return { docState: cached, project };
  }
  const fresh = createInitialDocumentaryState({
    projectId,
    title: project?.title ?? undefined,
    topic: project?.topic ?? undefined,
  });
  return { docState: fresh, project };
}

export async function saveDocumentaryState(
  docState: DocumentaryProjectState,
  project?: WorkspaceProject | null,
): Promise<void> {
  writeWorkspaceRecord(`${DOC_LS_PREFIX}${docState.projectId}`, docState);
  if (project && !project._localOnly) {
    const mergedMeta = {
      ...((project.metadata ?? {}) as Record<string, unknown>),
      documentary_state: docState,
    };
    await supabase
      .from("projects")
      .update({
        title: docState.title,
        topic: docState.topic,
        metadata: mergedMeta as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq("id", project.id);
  }
}

export async function listStudioCharacters(userId: string): Promise<StudioCharacter[]> {
  const local = readWorkspaceRecord<StudioCharacter[]>(`${CHAR_LS_KEY}:${userId}`, []);
  try {
    const { data } = await supabase
      .from("characters")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    if (data && data.length > 0) {
      const byId = new Map(local.map((c) => [c.id, c]));
      for (const row of data) {
        const meta = (row.metadata ?? {}) as Record<string, unknown>;
        if (meta.studioCharacter) {
          byId.set(row.id, meta.studioCharacter as StudioCharacter);
        } else if (!byId.has(row.id)) {
          byId.set(row.id, {
            id: row.id,
            ownerId: row.user_id,
            name: row.name,
            category: "human",
            role: row.character_type ?? "Character",
            backstory: row.description ?? "",
            appearance: row.description ?? "",
            faceTraits: "",
            hairstyle: "",
            clothing: row.outfit ?? "",
            accessories: "",
            bodyProportions: "",
            artStyle: row.style ?? "cinematic",
            defaultExpressions: ["Neutral"],
            defaultPoses: ["Portrait"],
            voicePreference: row.voice_id ?? "Natural",
            status: "approved",
            favorite: false,
            referenceSheet: row.reference_image_url
              ? { front: { assetId: `ast_${row.id}`, url: row.reference_image_url, approved: true } }
              : {},
            usedInProjectIds: [],
            referencedAssetIds: [],
            versions: [],
            isRealPersonLikeness: false,
            consentAttested: false,
            provenanceNote: "Imported from Supabase characters table",
            measuredSimilarityMethod: null,
            updatedAt: row.updated_at,
          });
        }
      }
      return [...byId.values()];
    }
  } catch {
    /* fallback to local */
  }
  return local;
}

export async function saveStudioCharacter(userId: string, char: StudioCharacter): Promise<StudioCharacter[]> {
  const existing = await listStudioCharacters(userId);
  const next = [char, ...existing.filter((c) => c.id !== char.id)];
  writeWorkspaceRecord(`${CHAR_LS_KEY}:${userId}`, next);
  try {
    const refUrl = char.referenceSheet.front?.url ?? Object.values(char.referenceSheet)[0]?.url ?? null;
    await supabase.from("characters").upsert({
      id: char.id.startsWith("chr_") ? crypto.randomUUID() : char.id,
      user_id: userId,
      name: char.name,
      character_type: char.category,
      description: `${char.appearance} ${char.clothing}`.trim(),
      outfit: char.clothing,
      style: char.artStyle,
      reference_image_url: refUrl?.startsWith("data:") ? null : refUrl,
      metadata: { studioCharacter: char } as unknown as Json,
      updated_at: new Date().toISOString(),
    });
  } catch {
    /* preserve local persistence even when offline */
  }
  return next;
}

export function deleteStudioCharacterLocal(userId: string, charId: string): StudioCharacter[] {
  const existing = readWorkspaceRecord<StudioCharacter[]>(`${CHAR_LS_KEY}:${userId}`, []);
  const next = existing.filter((c) => c.id !== charId);
  writeWorkspaceRecord(`${CHAR_LS_KEY}:${userId}`, next);
  return next;
}

export function listStudioImageHistory(userId: string): StudioImageVersion[] {
  return readWorkspaceRecord<StudioImageVersion[]>(`${IMG_LS_KEY}:${userId}`, []);
}

export function saveStudioImageVersion(userId: string, item: StudioImageVersion): StudioImageVersion[] {
  const current = listStudioImageHistory(userId);
  const next = [item, ...current.filter((x) => x.id !== item.id)].slice(0, 80);
  writeWorkspaceRecord(`${IMG_LS_KEY}:${userId}`, next);
  return next;
}

export function deleteStudioImageVersion(userId: string, id: string): StudioImageVersion[] {
  const current = listStudioImageHistory(userId);
  const next = current.filter((x) => x.id !== id);
  writeWorkspaceRecord(`${IMG_LS_KEY}:${userId}`, next);
  return next;
}
