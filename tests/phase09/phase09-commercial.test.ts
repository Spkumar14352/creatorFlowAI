import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  InMemoryCreditLedger,
  computeCustomerWallet,
  buildAuthorizedRazorpayOrderQuote,
  computeHmacSha256Hex,
  verifyRazorpaySignatureHmac,
  createPaymentReconciliationStore,
  computeUnitEconomics,
  runReadOnlyFinancialSimulation,
  checkAdminPermission,
  createAdminGovernanceService,
  checkSpendCircuitBreaker,
  validateTestCoupon,
  readPhase09Workspace,
} from "../../src/lib/production/index.ts";
import { PLANS, CREDIT_PACKS } from "../../src/lib/constants.ts";
import { CREDIT_FLOOR_USD, MARKUP } from "../../src/lib/model-catalog.ts";

test("Phase 09 Catalog Guard: preserves approved plan prices, credit packs, floor & markup", () => {
  assert.equal(CREDIT_FLOOR_USD, 0.0108);
  assert.equal(MARKUP, 2.0);
  const creator = PLANS.find((p) => p.id === "creator");
  assert.ok(creator);
  assert.equal(creator.price, "$19");
  assert.equal(CREDIT_PACKS.length >= 3, true);
});

test("Scenario A: Server Razorpay quote rejects tampering, verifies HMAC-SHA256 & dedupes callbacks/webhooks", async () => {
  const quote = buildAuthorizedRazorpayOrderQuote({
    kind: "pack",
    itemId: "pack_250",
    usdToInrRate: 85,
  });
  assert.equal(quote.ok, true);
  if (!quote.ok) return;
  assert.equal(quote.creditsToGrant, 250);
  assert.equal(quote.computedInrPaise, 7 * 85 * 100);

  const tampered = buildAuthorizedRazorpayOrderQuote({
    kind: "pack",
    itemId: "pack_250",
    usdToInrRate: 85,
    clientSubmittedPaise: 100, // Client tampered down to Rs 1
  });
  assert.equal(tampered.ok, false);
  if (!tampered.ok) {
    assert.equal(tampered.errorCode, "amount_tampering_detected");
  }

  const secret = "rzp_test_isolated_unit_secret";
  const payload = "order_P09_001|pay_P09_001";
  const sig = await computeHmacSha256Hex(secret, payload);
  assert.equal(await verifyRazorpaySignatureHmac({ secret, payload, providedSignatureHex: sig }), true);
  assert.equal(
    await verifyRazorpaySignatureHmac({ secret, payload, providedSignatureHex: "0".repeat(sig.length) }),
    false,
  );

  const store = createPaymentReconciliationStore();
  // 1. Browser callback grants credits once
  const firstGrant = store.processWebhookOrCallback({
    eventId: "cb_pay_001",
    orderId: "order_P09_001",
    eventType: "payment.captured",
    signatureValid: true,
    creditsForOrder: 100,
  });
  assert.equal(firstGrant.accepted, true);
  assert.equal(firstGrant.creditsDelta, 100);

  // 2. Arriving Razorpay webhook for the SAME order does NOT double-grant credits
  const webhookRetry = store.processWebhookOrCallback({
    eventId: "evt_wh_001",
    orderId: "order_P09_001",
    eventType: "payment.captured",
    signatureValid: true,
    creditsForOrder: 100,
  });
  assert.equal(webhookRetry.duplicate, true);
  assert.equal(webhookRetry.creditsDelta, 0);

  // 3. Invalid webhook signature is rejected
  const badSig = store.processWebhookOrCallback({
    eventId: "evt_bad",
    orderId: "order_bad",
    eventType: "payment.captured",
    signatureValid: false,
    creditsForOrder: 500,
  });
  assert.equal(badSig.accepted, false);
  assert.equal(badSig.creditsDelta, 0);

  // 4. Refund reverses granted credits cleanly
  const refundRes = store.processWebhookOrCallback({
    eventId: "evt_ref_001",
    orderId: "order_P09_001",
    eventType: "refund.processed",
    signatureValid: true,
    creditsForOrder: 100,
  });
  assert.equal(refundRes.creditsDelta, -100);
});

test("Scenario B & C: Customer wallet separates reserved credits from spendable & atomic ledger prevents overspend", async () => {
  const wallet = computeCustomerWallet({
    userId: "cust_01",
    planCode: "creator",
    status: "active",
    billingInterval: "monthly",
    totalBalance: 250,
    reservedCredits: 40,
    consumedThisCycle: 50,
    monthlyLimit: 1200,
  });
  assert.equal(wallet.availableCredits, 250);
  assert.equal(wallet.reservedCredits, 40);
  assert.equal(wallet.spendableNowCredits, 210);

  const ledger = new InMemoryCreditLedger({ cust_01: 30 });
  const [r1, r2] = await Promise.all([
    ledger.reserve({ userId: "cust_01", amount: 20, action: "video_render", idempotencyKey: "job_1" }),
    ledger.reserve({ userId: "cust_01", amount: 20, action: "video_render", idempotencyKey: "job_2" }),
  ]);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.code, "insufficient_credits");
  if (r1.ok) {
    const refunded = await ledger.refund(r1.ledgerId, "Simulated provider failure");
    assert.equal(refunded.ok, true);
    assert.equal(refunded.refundedCredits, 20);
    const secondRefund = await ledger.refund(r1.ledgerId, "Duplicate refund retry");
    assert.equal(secondRefund.alreadyRefunded, true);
    assert.equal(ledger.getBalance("cust_01"), 30);
  }
});

test("Scenario D: Integer micro-USD FinOps distinguishes incomplete entries & keeps Profit Simulator strictly read-only", () => {
  const state = readPhase09Workspace();
  const complete = computeUnitEconomics({
    collectedCashUsdCents: 2900,
    recognizedRevenueUsdCents: 2900,
    refundedUsdCents: 0,
    usageEntries: state.usageMeterSamples,
  });
  assert.equal(complete.dataCompleteness, "complete");
  assert.equal(complete.directProviderCostMicroUsd, 1800);

  const withMissingCost = computeUnitEconomics({
    collectedCashUsdCents: 2900,
    recognizedRevenueUsdCents: 2900,
    refundedUsdCents: 0,
    usageEntries: [
      ...state.usageMeterSamples,
      {
        ...state.usageMeterSamples[0],
        usageId: "um_missing_price",
        estimatedMicroUsd: null,
        confirmedMicroUsd: null,
        reconciliationStatus: "unavailable",
      },
    ],
  });
  assert.equal(withMissingCost.dataCompleteness, "incomplete");
  assert.equal(withMissingCost.missingCostEntriesCount, 1);
  assert.equal(withMissingCost.grossProfitUsdCents, null); // Missing provider pricing is NEVER silently treated as 0

  const sim = runReadOnlyFinancialSimulation({
    proposedPlanPriceUsd: 49,
    includedCredits: 2500,
    expectedCreditUtilizationPct: 70,
    avgProviderCostPerCreditUsd: 0.0108,
    estimatedRenderCostPerSubUsd: 0.5,
    storageCostPerSubUsd: 0.25,
    gatewayFeePct: 2,
    refundRatePct: 2,
    activeSubscribers: 100,
  });
  assert.equal(sim.hypothetical, true);
  assert.equal(sim.mutatesLivePricing, false);
  assert.equal(typeof sim.estimatedGrossMarginPct, "number");
  assert.equal(PLANS.find((p) => p.id === "creator")?.price, "$19");
});

test("Scenario E: 5-role Admin RBAC, self-escalation guard, secret redaction & append-only SQL migration", () => {
  const deniedSupportRefund = checkAdminPermission({
    actorUserId: "sup_1",
    actorRole: "support_admin",
    action: "issue_refund_or_credit_adjust",
    targetUserId: "cust_1",
  });
  assert.equal(deniedSupportRefund.allowed, false);

  const deniedSelfEscalation = checkAdminPermission({
    actorUserId: "owner_1",
    actorRole: "owner_super_admin",
    action: "assign_admin_role",
    targetUserId: "owner_1",
  });
  assert.equal(deniedSelfEscalation.allowed, false);

  const gov = createAdminGovernanceService([]);
  const auditAttempt = gov.executeAuthorizedAction({
    actorUserId: "owner_1",
    actorRole: "owner_super_admin",
    action: "issue_refund_or_credit_adjust",
    targetTable: "credit_ledger",
    targetId: "led_01",
    reason: "Refund authorized after provider error sk-secretkey999999999",
    previousSummary: "rzp_test_ABC1234567",
  });
  assert.equal(auditAttempt.allowed, true);
  assert.equal(auditAttempt.entry.reason.includes("sk-secretkey"), false);
  assert.equal(auditAttempt.entry.reason.includes("[REDACTED_KEY]"), true);
  assert.equal(auditAttempt.entry.previousSummary, "[REDACTED_RZP_KEY]");

  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20261202000400_phase09_commercial_admin.sql"),
    "utf8",
  );
  assert.match(sql, /prevent_audit_mutation/);
  assert.match(sql, /public\.is_admin\(auth\.uid\(\)\)/);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/i);
});

test("Scenario F: Spending ceilings, circuit breaker & Test Coupon validity guards", () => {
  const policy = {
    maxMicroUsdPerGeneration: 500_000, // $0.50
    maxDailyMicroUsd: 25_000_000, // $25.00
    maxMonthlyMicroUsd: 250_000_000,
    spentDailyMicroUsd: 24_800_000,
    spentMonthlyMicroUsd: 100_000_000,
    circuitBreakerOpen: false,
  };
  assert.equal(checkSpendCircuitBreaker(policy, 100_000).allowed, true);
  assert.equal(checkSpendCircuitBreaker(policy, 300_000).allowed, false); // Would exceed $25 daily cap
  assert.equal(checkSpendCircuitBreaker(policy, 600_000).allowed, false); // Exceeds $0.50 per-generation cap
  assert.equal(checkSpendCircuitBreaker({ ...policy, circuitBreakerOpen: true }, 10_000).allowed, false);

  const expired = validateTestCoupon({
    coupon: {
      code: "TEST50",
      discountType: "percent",
      value: 50,
      eligiblePlanCodes: ["creator"],
      expiresAtIso: "2020-01-01T00:00:00Z",
      maxRedemptions: 100,
      currentRedemptions: 0,
    },
    planCode: "creator",
    userAlreadyRedeemedCodes: [],
    nowIso: "2026-12-02T00:00:00Z",
  });
  assert.equal(expired.valid, false);

  const duplicateUse = validateTestCoupon({
    coupon: {
      code: "LAUNCH20",
      discountType: "percent",
      value: 20,
      eligiblePlanCodes: ["creator", "pro"],
      expiresAtIso: "2027-12-31T00:00:00Z",
      maxRedemptions: 500,
      currentRedemptions: 12,
    },
    planCode: "creator",
    userAlreadyRedeemedCodes: ["LAUNCH20"],
    nowIso: "2026-12-02T00:00:00Z",
  });
  assert.equal(duplicateUse.valid, false);

  const valid = validateTestCoupon({
    coupon: {
      code: "LAUNCH20",
      discountType: "percent",
      value: 20,
      eligiblePlanCodes: ["creator", "pro"],
      expiresAtIso: "2027-12-31T00:00:00Z",
      maxRedemptions: 500,
      currentRedemptions: 12,
    },
    planCode: "creator",
    userAlreadyRedeemedCodes: [],
    nowIso: "2026-12-02T00:00:00Z",
  });
  assert.equal(valid.valid, true);
});
