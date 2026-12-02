/**
 * Phase 07 — Human Approval Center Foundation (§19, §25, §29).
 *
 * Security & Integrity Rules:
 *  - Every approval is bound to `artifactHash` (exact version hash of script, storyboard, render, or publish kit).
 *  - Editing any approved artifact generates a new `artifactHash` and automatically invalidates prior approval
 *    so unreviewed edits can never auto-publish under an old approval stamp.
 *  - AI agents are never allowed to self-approve financial or publishing checkpoints (`approverKind !== "agent"`).
 */

import { computeVaultContentHash } from "./virtual-vault";

export type ApprovalTargetType =
  | "script"
  | "storyboard"
  | "thumbnail"
  | "final_render"
  | "publish_package"
  | "automation_workflow"
  | "comment_reply";

export type ApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "changes_requested"
  | "invalidated_by_edit";

export type ApprovalItem = {
  approvalId: string;
  userId: string;
  seriesId: string | null;
  episodeId: string | null;
  projectId: string | null;
  targetType: ApprovalTargetType;
  targetLabel: string;
  artifactHash: string;
  versionNumber: number;
  status: ApprovalStatus;
  reviewerId: string | null;
  reviewerNotes: string | null;
  createdAt: string;
  decidedAt: string | null;
};

export function createApprovalCenter(initial: ApprovalItem[] = []) {
  const items = [...initial];

  function submitForApproval(input: {
    userId: string;
    seriesId?: string | null;
    episodeId?: string | null;
    projectId?: string | null;
    targetType: ApprovalTargetType;
    targetLabel: string;
    payloadForHash: string;
    versionNumber: number;
  }): ApprovalItem {
    const artifactHash = computeVaultContentHash([
      input.targetType,
      String(input.versionNumber),
      input.payloadForHash,
    ]);

    // Invalidate any previously approved checkpoint for the same episode/target when hash changes
    for (const existing of items) {
      const sameScope =
        existing.userId === input.userId &&
        existing.episodeId === (input.episodeId ?? null) &&
        existing.projectId === (input.projectId ?? null) &&
        existing.targetType === input.targetType;
      if (sameScope && existing.status === "approved" && existing.artifactHash !== artifactHash) {
        existing.status = "invalidated_by_edit";
        existing.reviewerNotes = `Superseded by edit (v${input.versionNumber} hash=${artifactHash})`;
      }
    }

    const record: ApprovalItem = {
      approvalId: `apr_${Math.random().toString(36).slice(2, 10)}`,
      userId: input.userId,
      seriesId: input.seriesId ?? null,
      episodeId: input.episodeId ?? null,
      projectId: input.projectId ?? null,
      targetType: input.targetType,
      targetLabel: input.targetLabel,
      artifactHash,
      versionNumber: input.versionNumber,
      status: "pending",
      reviewerId: null,
      reviewerNotes: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    items.unshift(record);
    return record;
  }

  function decideApproval(input: {
    approvalId: string;
    reviewerId: string;
    reviewerIsHuman: boolean;
    decision: "approved" | "rejected" | "changes_requested";
    expectedArtifactHash: string;
    notes?: string;
  }): ApprovalItem {
    if (!input.reviewerIsHuman) {
      throw new Error("SECURITY: Automated agents cannot self-approve human checkpoints.");
    }
    const item = items.find((a) => a.approvalId === input.approvalId);
    if (!item) throw new Error(`Approval item not found: ${input.approvalId}`);
    if (item.artifactHash !== input.expectedArtifactHash) {
      throw new Error(
        `Exact-version mismatch: artifact changed (${item.artifactHash} != ${input.expectedArtifactHash}). Refresh and review the latest version.`,
      );
    }
    item.status = input.decision;
    item.reviewerId = input.reviewerId;
    item.reviewerNotes = input.notes?.trim() || null;
    item.decidedAt = new Date().toISOString();
    return item;
  }

  function verifyApprovedArtifact(input: {
    episodeId?: string | null;
    projectId?: string | null;
    targetType: ApprovalTargetType;
    currentArtifactHash: string;
  }): { valid: boolean; reason?: string } {
    const match = items.find(
      (a) =>
        a.episodeId === (input.episodeId ?? null) &&
        a.projectId === (input.projectId ?? null) &&
        a.targetType === input.targetType &&
        a.status === "approved",
    );
    if (!match) {
      return { valid: false, reason: `No active human approval for "${input.targetType}".` };
    }
    if (match.artifactHash !== input.currentArtifactHash) {
      return {
        valid: false,
        reason: `Artifact was edited after approval (${match.artifactHash} -> ${input.currentArtifactHash}). Re-approval required.`,
      };
    }
    return { valid: true };
  }

  return {
    listApprovals: (userId?: string) => (userId ? items.filter((i) => i.userId === userId) : [...items]),
    submitForApproval,
    decideApproval,
    verifyApprovedArtifact,
  };
}
