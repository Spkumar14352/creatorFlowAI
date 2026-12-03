import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

test("Stage 12A DEF-11: listPricingPlans, auth middleware & server clients resolve public VITE_* runtime fallbacks while keeping service role process.env-only", () => {
  const pricingSrc = readFileSync(resolve(process.cwd(), "src/lib/pricing.functions.ts"), "utf8");
  assert.match(pricingSrc, /metaEnv\?\.VITE_SUPABASE_URL/);
  assert.match(pricingSrc, /metaEnv\?\.VITE_SUPABASE_PUBLISHABLE_KEY/);
  assert.equal(pricingSrc.slice(0, pricingSrc.indexOf("adminListPricingPlans")).includes("SERVICE_ROLE"), false);

  const authMwSrc = readFileSync(resolve(process.cwd(), "src/integrations/supabase/auth-middleware.ts"), "utf8");
  assert.match(authMwSrc, /metaEnv\?\.VITE_SUPABASE_URL/);
  assert.match(authMwSrc, /metaEnv\?\.VITE_SUPABASE_PUBLISHABLE_KEY/);

  const routeAuthSrc = readFileSync(resolve(process.cwd(), "src/lib/route-auth.server.ts"), "utf8");
  assert.match(routeAuthSrc, /metaEnv\?\.VITE_SUPABASE_URL/);
  assert.match(routeAuthSrc, /metaEnv\?\.VITE_SUPABASE_PUBLISHABLE_KEY/);

  const serverClientSrc = readFileSync(resolve(process.cwd(), "src/integrations/supabase/client.server.ts"), "utf8");
  assert.match(serverClientSrc, /metaEnv\?\.VITE_SUPABASE_URL/);
  assert.equal(/metaEnv\?\.VITE_SUPABASE_SERVICE_ROLE_KEY/.test(serverClientSrc), false);
});

test("Stage 12A DEF-12 & Deploy Hygiene: honest How-It-Works copy & .vercelignore exclusions", () => {
  const howItWorks = readFileSync(resolve(process.cwd(), "src/routes/how-it-works.tsx"), "utf8");
  assert.equal(/Publish directly to Instagram, Facebook and YouTube/i.test(howItWorks), false);
  assert.match(howItWorks, /OAuth reviews/);

  assert.equal(existsSync(resolve(process.cwd(), ".vercelignore")), true);
  const vercelIgnore = readFileSync(resolve(process.cwd(), ".vercelignore"), "utf8");
  for (const excluded of [".env.local", ".local-artifacts/", "design-references/", "docs/", "tests/"]) {
    assert.equal(vercelIgnore.includes(excluded), true, `.vercelignore must exclude ${excluded}`);
  }
});

test("Stage 12B DB Migration & RLS Baseline Integrity: anon pricing_plans read policy + additive migrations present", () => {
  const baseSql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20260714145822_cb272015-c9f7-4aaf-9952-855cb823aa35.sql"),
    "utf8",
  );
  assert.match(baseSql, /GRANT SELECT ON public\.pricing_plans TO anon/i);
  for (const mig of [
    "20261202000100_phase03_production_foundation.sql",
    "20261202000200_phase07_vault_series_automation.sql",
    "20261202000300_phase08_export_publish_analytics.sql",
    "20261202000400_phase09_commercial_admin.sql",
  ]) {
    assert.equal(existsSync(resolve(process.cwd(), "supabase/migrations", mig)), true);
  }
});
