/**
 * Phase 09 — Screen 24 Commercial Systems, Customer Wallet & Razorpay Integrity Verification (§8–§14).
 *
 * Security & Business-Rule Guarantees:
 *  - Preserves existing PLANS, CREDIT_PACKS, CREDIT_FLOOR_USD, and MARKUP without changing prices.
 *  - Separates `availableCredits`, `reservedCredits`, `consumedCredits`, `purchasedCredits`, `subscriptionCredits`, `refundedCredits`.
 *  - Prevents reserved credits from showing as spendable.
 *  - Hides internal provider costs/margins from customer wallet views.
 *  - Verifies Razorpay order/payment & webhook HMAC-SHA256 signatures using integer paise/cents + webhook dedupe.
 */

import { PLANS, CREDIT_PACKS } from "@/lib/constants";

export type CustomerWalletSnapshot = {
  userId: string;
  planCode: string;
  planName: string;
  status: "active" | "trialing" | "cancelled" | "halted" | "free";
  billingInterval: "monthly" | "yearly" | "lifetime" | "none";
  availableCredits: number;
  reservedCredits: number;
  spendableNowCredits: number; // Strictly excludes reservedCredits
  consumedThisCycle: number;
  monthlyLimit: number;
  purchasedCredits: number;
  subscriptionCredits: number;
  refundedCredits: number;
  promotionalCredits: number;
  renewsAtIso: string | null;
  startedAtIso: string | null;
};

export type WalletTransactionView = {
  txId: string;
  type: "subscription_allocation" | "credit_purchase" | "generation_reserve" | "generation_settle" | "reservation_release" | "refund" | "promo";
  amount: number;
  projectId: string | null;
  engineLabel: string;
  reason: string; // Customer-safe description; zero internal vendor margins or secret keys
  createdAtIso: string;
};

export function computeCustomerWallet(input: {
  userId: string;
  planCode: string;
  status: CustomerWalletSnapshot["status"];
  billingInterval: CustomerWalletSnapshot["billingInterval"];
  totalBalance: number;
  reservedCredits: number;
  consumedThisCycle: number;
  monthlyLimit: number;
  purchasedCredits?: number;
  subscriptionCredits?: number;
  refundedCredits?: number;
  promotionalCredits?: number;
  renewsAtIso?: string | null;
  startedAtIso?: string | null;
}): CustomerWalletSnapshot {
  const safeBalance = Math.max(0, Math.floor(input.totalBalance));
  const safeReserved = Math.max(0, Math.floor(input.reservedCredits));
  const matchedPlan = PLANS.find((p) => p.id === input.planCode.toLowerCase()) ?? PLANS[0];

  return {
    userId: input.userId,
    planCode: matchedPlan.id,
    planName: matchedPlan.name,
    status: input.status,
    billingInterval: input.billingInterval,
    availableCredits: safeBalance,
    reservedCredits: safeReserved,
    spendableNowCredits: Math.max(0, safeBalance - safeReserved),
    consumedThisCycle: Math.max(0, Math.floor(input.consumedThisCycle)),
    monthlyLimit: Math.max(0, Math.floor(input.monthlyLimit)),
    purchasedCredits: Math.max(0, Math.floor(input.purchasedCredits ?? 0)),
    subscriptionCredits: Math.max(0, Math.floor(input.subscriptionCredits ?? 0)),
    refundedCredits: Math.max(0, Math.floor(input.refundedCredits ?? 0)),
    promotionalCredits: Math.max(0, Math.floor(input.promotionalCredits ?? 0)),
    renewsAtIso: input.renewsAtIso ?? null,
    startedAtIso: input.startedAtIso ?? null,
  };
}

/**
 * Computes authoritative integer INR paise order amount server-side from catalog price & FX rate.
 * Rejects any mismatched client-supplied amount (`amount_tampering_detected`).
 */
export function buildAuthorizedRazorpayOrderQuote(input: {
  kind: "pack" | "plan";
  itemId: string;
  usdToInrRate: number;
  clientSubmittedPaise?: number;
  discountPct?: number;
}): {
  ok: true;
  itemId: string;
  listedUsdCents: number;
  computedInrPaise: number;
  creditsToGrant: number;
} | { ok: false; errorCode: string; message: string } {
  if (!Number.isFinite(input.usdToInrRate) || input.usdToInrRate <= 0) {
    return { ok: false, errorCode: "invalid_fx_rate", message: "Server FX rate is invalid." };
  }

  let priceUsd = 0;
  let creditsToGrant = 0;

  if (input.kind === "pack") {
    const pack = CREDIT_PACKS.find((p) => p.id === input.itemId);
    if (!pack) {
      return { ok: false, errorCode: "unknown_pack", message: `Unknown credit pack "${input.itemId}".` };
    }
    priceUsd = pack.priceUSD;
    creditsToGrant = pack.credits;
  } else {
    const plan = PLANS.find((p) => p.id === input.itemId);
    if (!plan || plan.id === "free") {
      return { ok: false, errorCode: "unknown_plan", message: `Plan "${input.itemId}" is not purchasable.` };
    }
    priceUsd = Number(String(plan.price).replace(/[^0-9.]/g, "")) || 0;
    creditsToGrant = Number((plan as { monthlyCredits?: number; includedCredits?: number }).monthlyCredits || (plan as { includedCredits?: number }).includedCredits || 0);
  }

  const discountFactor = input.discountPct ? Math.max(0.05, 1 - Math.min(95, input.discountPct) / 100) : 1;
  const listedUsdCents = Math.round(priceUsd * 100);
  const inrRupees = Math.max(1, Math.round(priceUsd * discountFactor * input.usdToInrRate));
  const computedInrPaise = inrRupees * 100;

  if (
    input.clientSubmittedPaise !== undefined &&
    Math.abs(input.clientSubmittedPaise - computedInrPaise) > 0
  ) {
    return {
      ok: false,
      errorCode: "amount_tampering_detected",
      message: `Client-submitted amount (${input.clientSubmittedPaise} paise) rejected vs server price (${computedInrPaise} paise).`,
    };
  }

  return {
    ok: true,
    itemId: input.itemId,
    listedUsdCents,
    computedInrPaise,
    creditsToGrant,
  };
}

/**
 * Verifies Razorpay HMAC-SHA256 signatures using Web Crypto subtle API (Edge & Node compatible).
 * Works cleanly for both Payment verification (`orderId|paymentId`) and raw Webhook body verification.
 */
export async function computeHmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyRazorpaySignatureHmac(input: {
  secret: string;
  payload: string;
  providedSignatureHex: string;
}): Promise<boolean> {
  if (!input.secret || !input.providedSignatureHex) return false;
  const expected = await computeHmacSha256Hex(input.secret, input.payload);
  if (expected.length !== input.providedSignatureHex.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ input.providedSignatureHex.charCodeAt(i);
  }
  return diff === 0;
}

export function createPaymentReconciliationStore() {
  const processedEvents = new Set<string>();
  const fulfilledOrders = new Map<string, { creditsGranted: number; status: string }>();

  function processWebhookOrCallback(input: {
    eventId: string;
    orderId: string;
    eventType: "payment.captured" | "payment.failed" | "subscription.activated" | "refund.processed";
    signatureValid: boolean;
    creditsForOrder: number;
  }): { accepted: boolean; duplicate: boolean; creditsDelta: number; reason: string } {
    if (!input.signatureValid) {
      return { accepted: false, duplicate: false, creditsDelta: 0, reason: "Invalid Razorpay HMAC signature rejected." };
    }
    if (processedEvents.has(input.eventId)) {
      return { accepted: true, duplicate: true, creditsDelta: 0, reason: `Duplicate webhook event "${input.eventId}" safely ignored.` };
    }
    processedEvents.add(input.eventId);

    if (input.eventType === "payment.captured" || input.eventType === "subscription.activated") {
      if (fulfilledOrders.has(input.orderId)) {
        return {
          accepted: true,
          duplicate: true,
          creditsDelta: 0,
          reason: `Order "${input.orderId}" already fulfilled (prevents browser+webhook double grant).`,
        };
      }
      fulfilledOrders.set(input.orderId, { creditsGranted: input.creditsForOrder, status: "paid" });
      return {
        accepted: true,
        duplicate: false,
        creditsDelta: input.creditsForOrder,
        reason: `Granted ${input.creditsForOrder} credits once for verified order "${input.orderId}".`,
      };
    }

    if (input.eventType === "payment.failed") {
      return { accepted: true, duplicate: false, creditsDelta: 0, reason: "Failed payment logged without granting credits." };
    }

    const prev = fulfilledOrders.get(input.orderId);
    const rev = prev ? -prev.creditsGranted : 0;
    if (prev) prev.status = "refunded";
    return {
      accepted: true,
      duplicate: false,
      creditsDelta: rev,
      reason: `Refund reconciled cleanly (${rev} credits reversed).`,
    };
  }

  return {
    processWebhookOrCallback,
    getFulfilledOrder: (orderId: string) => fulfilledOrders.get(orderId) ?? null,
  };
}
