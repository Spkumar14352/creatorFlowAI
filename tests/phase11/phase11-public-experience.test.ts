import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  VERIFIED_PUBLIC_FEATURES,
  createDefaultOnboardingState,
  completeOnboardingIdempotent,
  shouldRedirectToOnboarding,
  HELP_CATEGORIES,
  HELP_ARTICLES,
  searchHelpArticles,
  validateSupportAttachment,
  createSupportTicketStore,
  buildPublicStructuredDataJsonLd,
} from "../../src/lib/production/index.ts";
import { getSafeAuthRedirect } from "../../src/lib/auth-redirect.ts";

test("§19 SEO, Sitemap & Robots: public routes indexed, private/auth/recovery routes excluded", () => {
  const sitemap = readFileSync(resolve(process.cwd(), "public/sitemap.xml"), "utf8");
  assert.match(sitemap, /\/features</);
  assert.match(sitemap, /\/pricing</);
  assert.match(sitemap, /\/help</);
  assert.match(sitemap, /\/refund-policy</);
  assert.equal(/\/admin|\/dashboard|\/onboarding|\/reset-password/.test(sitemap), false);

  const robots = readFileSync(resolve(process.cwd(), "public/robots.txt"), "utf8");
  assert.match(robots, /Disallow:\s*\/dashboard/);
  assert.match(robots, /Disallow:\s*\/admin/);
  assert.match(robots, /Disallow:\s*\/onboarding/);
  assert.match(robots, /Disallow:\s*\/reset-password/);

  const jsonLd = buildPublicStructuredDataJsonLd();
  assert.equal(jsonLd["@graph"].length, 2);
});

test("§9–§13 Public Marketing Honesty: zero invented testimonials, zero deferred weights advertised", () => {
  const indexSrc = readFileSync(resolve(process.cwd(), "src/routes/index.tsx"), "utf8");
  assert.equal(/WrittenTestimonialsSection|VideoTestimonialsSection/.test(indexSrc), false);
  assert.match(indexSrc, /From Idea to/);
  assert.match(indexSrc, /Your Next Great Content Starts Here/);

  assert.equal(VERIFIED_PUBLIC_FEATURES.length >= 8, true);
  assert.equal(
    VERIFIED_PUBLIC_FEATURES.some((f) => /Qwen|Wan 2\.2|Faster Whisper|Indic Parler/i.test(f.title + f.summary)),
    false,
  );
  const dist = VERIFIED_PUBLIC_FEATURES.find((f) => f.category === "distribution");
  assert.ok(dist);
  assert.equal(dist.badge, "mock_oauth_pending");
});

test("§10–§15 Auth Redirect Guard, Signup & Recovery Routes: open-redirect blocked, forgot/reset routes exist", () => {
  // Simulate window origin for getSafeAuthRedirect check when running in Node
  (globalThis as unknown as { window?: { location: { origin: string } } }).window = {
    location: { origin: "https://creatorflowai.prodxstore.com" },
  };
  try {
    assert.equal(getSafeAuthRedirect("/pricing"), "/pricing");
    assert.equal(getSafeAuthRedirect("https://evil.example/steal"), "/dashboard");
    assert.equal(getSafeAuthRedirect("//evil.example"), "/dashboard");
    assert.equal(getSafeAuthRedirect("/auth"), "/dashboard");
  } finally {
    delete (globalThis as unknown as { window?: unknown }).window;
  }

  assert.equal(existsSync(resolve(process.cwd(), "src/routes/forgot-password.tsx")), true);
  assert.equal(existsSync(resolve(process.cwd(), "src/routes/reset-password.tsx")), true);
  assert.equal(existsSync(resolve(process.cwd(), "src/routes/refund-policy.tsx")), true);
  const authSrc = readFileSync(resolve(process.cwd(), "src/routes/auth.tsx"), "utf8");
  assert.match(authSrc, /forgot-password/);
  assert.match(authSrc, /acceptedLegal/);
  assert.match(authSrc, /auth-confirm-pw/);
});

test("§14 Onboarding Idempotency: persists step state & never completes twice", () => {
  const s0 = createDefaultOnboardingState("u_p11");
  assert.equal(shouldRedirectToOnboarding(s0), true);

  const r1 = completeOnboardingIdempotent(s0);
  assert.equal(r1.alreadyCompleted, false);
  assert.equal(r1.state.status, "completed");
  assert.equal(shouldRedirectToOnboarding(r1.state), false);

  const r2 = completeOnboardingIdempotent(r1.state);
  assert.equal(r2.alreadyCompleted, true);
  assert.equal(r2.state.completedAtIso, r1.state.completedAtIso);
});

test("§17 Help Center Knowledge Base & Cross-User Support Ticket Ownership", () => {
  assert.equal(HELP_CATEGORIES.length, 6);
  assert.equal(HELP_ARTICLES.length >= 6, true);
  const teResults = searchHelpArticles("Telugu", "all");
  assert.equal(teResults.length >= 1, true);
  const billResults = searchHelpArticles("", "billing_credits");
  assert.equal(billResults.every((a) => a.category === "billing_credits"), true);

  assert.equal(validateSupportAttachment({ name: "../secret.png", byteSize: 500 }).valid, false);
  assert.equal(validateSupportAttachment({ name: "payload.exe", byteSize: 500 }).valid, false);
  assert.equal(validateSupportAttachment({ name: "huge.png", byteSize: 10 * 1024 * 1024 }).valid, false);
  assert.equal(validateSupportAttachment({ name: "capture.png", byteSize: 2048 }).valid, true);

  const store = createSupportTicketStore();
  const created = store.submitTicket({
    ownerUserId: "user_a",
    category: "billing_credits",
    subject: "Missing invoice PDF",
    description: "Need assistance downloading order invoice receipt.",
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(store.listTicketsForUser("user_a").length, 1);
  assert.equal(store.listTicketsForUser("user_b").length, 0);
  assert.equal(store.getTicketById(created.ticket.ticketId, "user_b").allowed, false);
  assert.equal(store.getTicketById(created.ticket.ticketId, "user_a").allowed, true);
});
