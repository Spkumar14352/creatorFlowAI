/**
 * Credit Transaction Integrity & Atomic Ledger Guard (§17).
 *
 * Mirrors existing Supabase RPCs (`reserve_credits`, `finalize_credits`,
 * `refund_credits_by_ledger`) so production logic and Phase 03 automated
 * tests share exact atomic semantics:
 *   - Server-only balance validation & spending caps
 *   - Idempotent reservation (prevents double charge on retries/duplicates)
 *   - Concurrency-safe balance reservation (cannot overspend under parallel jobs)
 *   - Idempotent settlement (settling twice never double-charges)
 *   - Explicit refund/release on job failure or cancellation
 */

export type LedgerEntryStatus = "reserved" | "settled" | "refunded" | "released";

export type LedgerEntry = {
  ledgerId: string;
  userId: string;
  projectId: string | null;
  jobId: string | null;
  idempotencyKey: string;
  action: string;
  reservedCredits: number;
  settledCredits: number;
  refundedCredits: number;
  status: LedgerEntryStatus;
  reason?: string;
  createdAt: string;
  updatedAt: string;
};

export type ReserveResult =
  | { ok: true; ledgerId: string; reused: boolean; balanceRemaining: number }
  | { ok: false; code: "insufficient_credits" | "budget_exceeded" | "invalid_amount"; message: string };

export type SettleResult = {
  ok: boolean;
  ledgerId: string;
  settledCredits: number;
  refundedExcessCredits: number;
  alreadySettled: boolean;
};

export type RefundResult = {
  ok: boolean;
  ledgerId: string;
  refundedCredits: number;
  alreadyRefunded: boolean;
};

export interface CreditLedgerPort {
  getBalance(userId: string): number;
  reserve(input: {
    userId: string;
    amount: number;
    action: string;
    projectId?: string | null;
    jobId?: string | null;
    idempotencyKey: string;
    projectBudgetRemaining?: number;
  }): Promise<ReserveResult>;
  settle(ledgerId: string, actualCredits?: number): Promise<SettleResult>;
  refund(ledgerId: string, reason: string): Promise<RefundResult>;
  getLedger(userId: string): LedgerEntry[];
}

/**
 * Deterministic in-memory atomic credit ledger for isolated Phase 03 tests
 * (zero real Supabase balance mutations). Uses synchronous single-tick critical
 * sections to serialize concurrent async reservations.
 */
export class InMemoryCreditLedger implements CreditLedgerPort {
  private balances = new Map<string, number>();
  private entries = new Map<string, LedgerEntry>();
  private idempotencyIndex = new Map<string, string>();
  private lockTail: Promise<void> = Promise.resolve();

  constructor(initialBalances: Record<string, number> = {}) {
    for (const [uid, bal] of Object.entries(initialBalances)) {
      this.balances.set(uid, Math.max(0, Math.floor(bal)));
    }
  }

  private withLock<T>(fn: () => T): Promise<T> {
    const run = this.lockTail.then(fn, fn);
    this.lockTail = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  getBalance(userId: string): number {
    return this.balances.get(userId) ?? 0;
  }

  getLedger(userId: string): LedgerEntry[] {
    return [...this.entries.values()].filter((e) => e.userId === userId);
  }

  reserve(input: {
    userId: string;
    amount: number;
    action: string;
    projectId?: string | null;
    jobId?: string | null;
    idempotencyKey: string;
    projectBudgetRemaining?: number;
  }): Promise<ReserveResult> {
    return this.withLock(() => {
      if (!Number.isInteger(input.amount) || input.amount < 0) {
        return { ok: false, code: "invalid_amount", message: "Credit amount must be a non-negative integer." };
      }

      const existingId = this.idempotencyIndex.get(`${input.userId}:${input.idempotencyKey}`);
      if (existingId) {
        const existing = this.entries.get(existingId)!;
        return {
          ok: true,
          ledgerId: existing.ledgerId,
          reused: true,
          balanceRemaining: this.getBalance(input.userId),
        };
      }

      if (
        input.projectBudgetRemaining !== undefined &&
        input.amount > input.projectBudgetRemaining
      ) {
        return {
          ok: false,
          code: "budget_exceeded",
          message: `Action cost (${input.amount} credits) exceeds project remaining budget (${input.projectBudgetRemaining}).`,
        };
      }

      const current = this.getBalance(input.userId);
      if (current < input.amount) {
        return {
          ok: false,
          code: "insufficient_credits",
          message: `Insufficient credits: need ${input.amount}, available ${current}.`,
        };
      }

      const nextBalance = current - input.amount;
      this.balances.set(input.userId, nextBalance);

      const ledgerId = `led_${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      const entry: LedgerEntry = {
        ledgerId,
        userId: input.userId,
        projectId: input.projectId ?? null,
        jobId: input.jobId ?? null,
        idempotencyKey: input.idempotencyKey,
        action: input.action,
        reservedCredits: input.amount,
        settledCredits: 0,
        refundedCredits: 0,
        status: "reserved",
        createdAt: now,
        updatedAt: now,
      };
      this.entries.set(ledgerId, entry);
      this.idempotencyIndex.set(`${input.userId}:${input.idempotencyKey}`, ledgerId);

      return { ok: true, ledgerId, reused: false, balanceRemaining: nextBalance };
    });
  }

  settle(ledgerId: string, actualCredits?: number): Promise<SettleResult> {
    return this.withLock(() => {
      const entry = this.entries.get(ledgerId);
      if (!entry) {
        return { ok: false, ledgerId, settledCredits: 0, refundedExcessCredits: 0, alreadySettled: false };
      }
      if (entry.status === "settled") {
        return {
          ok: true,
          ledgerId,
          settledCredits: entry.settledCredits,
          refundedExcessCredits: 0,
          alreadySettled: true,
        };
      }
      if (entry.status === "refunded" || entry.status === "released") {
        return { ok: false, ledgerId, settledCredits: 0, refundedExcessCredits: 0, alreadySettled: false };
      }

      const settleAmt =
        actualCredits === undefined
          ? entry.reservedCredits
          : Math.max(0, Math.min(entry.reservedCredits, Math.floor(actualCredits)));
      const excess = entry.reservedCredits - settleAmt;
      if (excess > 0) {
        this.balances.set(entry.userId, this.getBalance(entry.userId) + excess);
      }

      entry.settledCredits = settleAmt;
      entry.refundedCredits = excess;
      entry.status = "settled";
      entry.updatedAt = new Date().toISOString();

      return {
        ok: true,
        ledgerId,
        settledCredits: settleAmt,
        refundedExcessCredits: excess,
        alreadySettled: false,
      };
    });
  }

  refund(ledgerId: string, reason: string): Promise<RefundResult> {
    return this.withLock(() => {
      const entry = this.entries.get(ledgerId);
      if (!entry) return { ok: false, ledgerId, refundedCredits: 0, alreadyRefunded: false };
      if (entry.status === "refunded" || entry.status === "released") {
        return { ok: true, ledgerId, refundedCredits: entry.refundedCredits, alreadyRefunded: true };
      }

      const refundable =
        entry.status === "reserved"
          ? entry.reservedCredits
          : Math.max(0, entry.settledCredits - entry.refundedCredits);
      if (refundable > 0) {
        this.balances.set(entry.userId, this.getBalance(entry.userId) + refundable);
      }
      entry.refundedCredits += refundable;
      entry.status = "refunded";
      entry.reason = reason;
      entry.updatedAt = new Date().toISOString();

      return { ok: true, ledgerId, refundedCredits: refundable, alreadyRefunded: false };
    });
  }
}
