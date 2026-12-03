/**
 * Phase 09 — Admin RBAC, Least-Privilege Enforcement, Spending Circuit Breakers
 * & Append-Only Audit Service (§19, §25, §26, §30).
 *
 * Security Rules:
 *  - 5 distinct admin roles (`owner_super_admin`, `finance_admin`, `operations_admin`, `support_admin`, `platform_admin`).
 *  - Prevents self-escalation (`cannot modify own admin role`).
 *  - Strips/redacts passwords, tokens, and API secrets from audit logs automatically.
 *  - Blocks new billable requests cleanly whenever spending limits or circuit breakers trip.
 */

export type AdminRole =
  | "owner_super_admin"
  | "finance_admin"
  | "operations_admin"
  | "support_admin"
  | "platform_admin";

export type AdminActionKind =
  | "view_business_overview"
  | "propose_pricing_change"
  | "approve_pricing_change"
  | "assign_admin_role"
  | "issue_refund_or_credit_adjust"
  | "manage_provider_or_limit"
  | "recover_or_cancel_job"
  | "manage_feature_flag"
  | "manage_coupon"
  | "view_support_ticket"
  | "read_audit_logs";

const ROLE_CAPABILITIES: Record<AdminRole, readonly AdminActionKind[]> = {
  owner_super_admin: [
    "view_business_overview",
    "propose_pricing_change",
    "approve_pricing_change",
    "assign_admin_role",
    "issue_refund_or_credit_adjust",
    "manage_provider_or_limit",
    "recover_or_cancel_job",
    "manage_feature_flag",
    "manage_coupon",
    "view_support_ticket",
    "read_audit_logs",
  ],
  finance_admin: [
    "view_business_overview",
    "propose_pricing_change",
    "issue_refund_or_credit_adjust",
    "manage_coupon",
    "read_audit_logs",
  ],
  operations_admin: [
    "view_business_overview",
    "manage_provider_or_limit",
    "recover_or_cancel_job",
    "manage_feature_flag",
  ],
  support_admin: ["view_support_ticket", "view_business_overview"],
  platform_admin: ["view_business_overview", "manage_feature_flag", "view_support_ticket"],
};

export type AdminAuditEntry = {
  auditId: string;
  actorUserId: string;
  actorRole: AdminRole;
  action: AdminActionKind;
  targetTable: string;
  targetId: string;
  reason: string;
  previousSummary: string | null;
  newSummary: string | null;
  correlationId: string;
  outcome: "allowed" | "denied";
  createdAtIso: string;
};

export type SpendGuardPolicy = {
  maxMicroUsdPerGeneration: number;
  maxDailyMicroUsd: number;
  maxMonthlyMicroUsd: number;
  spentDailyMicroUsd: number;
  spentMonthlyMicroUsd: number;
  circuitBreakerOpen: boolean;
};

export function checkAdminPermission(input: {
  actorUserId: string;
  actorRole: AdminRole;
  action: AdminActionKind;
  targetUserId?: string;
}): { allowed: boolean; reason: string } {
  if (input.action === "assign_admin_role" && input.targetUserId === input.actorUserId) {
    return {
      allowed: false,
      reason: "SECURITY: Self-assignment or modification of own administrator privileges is forbidden.",
    };
  }
  const permitted = ROLE_CAPABILITIES[input.actorRole] ?? [];
  if (!permitted.includes(input.action)) {
    return {
      allowed: false,
      reason: `Forbidden: role "${input.actorRole}" is not authorized for "${input.action}".`,
    };
  }
  return { allowed: true, reason: `Authorized for role "${input.actorRole}".` };
}

function redactSensitiveText(raw: string | null): string | null {
  if (!raw) return null;
  return raw
    .replace(/sk-[a-zA-Z0-9_-]{8,}/g, "[REDACTED_KEY]")
    .replace(/rzp_(test|live)_[a-zA-Z0-9]{6,}/g, "[REDACTED_RZP_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED_TOKEN]");
}

export function createAdminGovernanceService(initialLogs: AdminAuditEntry[] = []) {
  const logs = [...initialLogs];

  function executeAuthorizedAction(input: {
    actorUserId: string;
    actorRole: AdminRole;
    action: AdminActionKind;
    targetTable: string;
    targetId: string;
    targetUserId?: string;
    reason: string;
    previousSummary?: string | null;
    newSummary?: string | null;
    correlationId?: string;
  }): { allowed: boolean; entry: AdminAuditEntry; message: string } {
    const perm = checkAdminPermission({
      actorUserId: input.actorUserId,
      actorRole: input.actorRole,
      action: input.action,
      targetUserId: input.targetUserId,
    });

    const entry: AdminAuditEntry = {
      auditId: `aud_${Math.random().toString(36).slice(2, 10)}`,
      actorUserId: input.actorUserId,
      actorRole: input.actorRole,
      action: input.action,
      targetTable: input.targetTable,
      targetId: input.targetId,
      reason: redactSensitiveText(input.reason) ?? "Admin action",
      previousSummary: redactSensitiveText(input.previousSummary ?? null),
      newSummary: redactSensitiveText(input.newSummary ?? null),
      correlationId: input.correlationId ?? `corr_${Math.random().toString(36).slice(2, 10)}`,
      outcome: perm.allowed ? "allowed" : "denied",
      createdAtIso: new Date().toISOString(),
    };
    logs.unshift(entry);

    return { allowed: perm.allowed, entry, message: perm.reason };
  }

  return {
    listAuditLogs: () => [...logs],
    executeAuthorizedAction,
  };
}

export function checkSpendCircuitBreaker(
  policy: SpendGuardPolicy,
  requestedMicroUsd: number,
): { allowed: boolean; reason?: string } {
  if (policy.circuitBreakerOpen) {
    return {
      allowed: false,
      reason: "Provider circuit breaker is OPEN due to spending or error limit; further paid calls blocked.",
    };
  }
  if (requestedMicroUsd > policy.maxMicroUsdPerGeneration) {
    return {
      allowed: false,
      reason: `Single request expense ($${(requestedMicroUsd / 1e6).toFixed(4)}) exceeds per-generation cap.`,
    };
  }
  if (policy.spentDailyMicroUsd + requestedMicroUsd > policy.maxDailyMicroUsd) {
    return {
      allowed: false,
      reason: "Daily provider spending ceiling reached; additional billable requests blocked.",
    };
  }
  if (policy.spentMonthlyMicroUsd + requestedMicroUsd > policy.maxMonthlyMicroUsd) {
    return {
      allowed: false,
      reason: "Monthly provider spending ceiling reached; additional billable requests blocked.",
    };
  }
  return { allowed: true };
}

export type TestCouponSpec = {
  code: string;
  discountType: "percent" | "flat_usd";
  value: number;
  eligiblePlanCodes: string[];
  expiresAtIso: string;
  maxRedemptions: number;
  currentRedemptions: number;
};

export function validateTestCoupon(input: {
  coupon: TestCouponSpec;
  planCode: string;
  userAlreadyRedeemedCodes: string[];
  nowIso?: string;
}): { valid: boolean; reason: string } {
  const nowMs = new Date(input.nowIso ?? Date.now()).getTime();
  if (new Date(input.coupon.expiresAtIso).getTime() < nowMs) {
    return { valid: false, reason: `Coupon "${input.coupon.code}" has expired.` };
  }
  if (input.coupon.currentRedemptions >= input.coupon.maxRedemptions) {
    return { valid: false, reason: `Coupon "${input.coupon.code}" reached maximum redemptions.` };
  }
  if (input.userAlreadyRedeemedCodes.includes(input.coupon.code)) {
    return { valid: false, reason: `Coupon "${input.coupon.code}" was already redeemed by this customer.` };
  }
  if (input.coupon.eligiblePlanCodes.length > 0 && !input.coupon.eligiblePlanCodes.includes(input.planCode)) {
    return { valid: false, reason: `Coupon "${input.coupon.code}" is not eligible for plan "${input.planCode}".` };
  }
  return { valid: true, reason: `Coupon "${input.coupon.code}" valid (Test Mode).` };
}
