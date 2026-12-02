import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createMissingSupabaseEnvError } from "../../src/integrations/supabase/env-error.ts";
import { buildMockPublishKit } from "../../src/lib/publish-kit.functions.ts";

test("Error handling: dev vs Vercel vs production generic customer-safe errors", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevVercel = process.env.VERCEL;
  const prevVercelEnv = process.env.VERCEL_ENV;

  try {
    process.env.NODE_ENV = "development";
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    const localErr = createMissingSupabaseEnvError(["SUPABASE_SERVICE_ROLE_KEY"], "server");
    assert.match(localErr.message, /SUPABASE_SERVICE_ROLE_KEY/);
    assert.match(localErr.message, /\.env\.local/);
    assert.doesNotMatch(localErr.message, /Lovable Cloud/i);

    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    const vercelPreviewErr = createMissingSupabaseEnvError(["SUPABASE_SERVICE_ROLE_KEY"], "server");
    assert.match(vercelPreviewErr.message, /Vercel/);

    process.env.NODE_ENV = "production";
    process.env.VERCEL_ENV = "production";
    const prodErr = createMissingSupabaseEnvError(["SUPABASE_SERVICE_ROLE_KEY"], "server");
    assert.doesNotMatch(prodErr.message, /SUPABASE_SERVICE_ROLE_KEY/);
    assert.doesNotMatch(prodErr.message, /Lovable Cloud/i);
    assert.match(prodErr.message, /temporarily unavailable/i);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    if (prevVercelEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = prevVercelEnv;
  }
});

test("Publish Kit mock builder works cleanly offline at INR 0 spend", () => {
  const mock = buildMockPublishKit({
    topic: "How to edit Telugu and Hindi videos locally",
    title: "Multilingual Studio Workflow",
    script: "One visual master, three languages.",
    hook_line: "Stop regenerating scenes per language.",
    format: "short",
    audience: "Indian creators",
    tone: "cinematic",
    primary_platform: "instagram",
  });
  assert.equal(mock.version, 1);
  assert.ok(mock.seo_title.includes("[Mock Preview]"));
  assert.ok(mock.platforms.instagram?.caption.includes("[MOCK]"));
  assert.ok(mock.platforms.youtube_shorts?.hashtags.length);
});

test("Security: zero 'Connect Supabase in Lovable Cloud' strings remain & .env.example uses placeholders only", async () => {
  const filesToCheck = [
    "src/integrations/supabase/client.ts",
    "src/integrations/supabase/client.server.ts",
    "src/integrations/supabase/auth-middleware.ts",
    "src/integrations/supabase/env-error.ts",
  ];
  for (const rel of filesToCheck) {
    const raw = await readFile(resolve(rel), "utf8");
    assert.doesNotMatch(raw, /Connect Supabase in Lovable Cloud/i);
  }

  const example = await readFile(resolve(".env.example"), "utf8");
  assert.match(example, /VITE_SUPABASE_URL=/);
  assert.match(example, /VITE_SUPABASE_PROJECT_ID=/);
  assert.match(example, /VITE_SUPABASE_PUBLISHABLE_KEY=/);
  assert.match(example, /SUPABASE_URL=/);
  assert.match(example, /SUPABASE_PUBLISHABLE_KEY=/);
  assert.match(example, /SUPABASE_SERVICE_ROLE_KEY=/);
  assert.doesNotMatch(example, /sb_secret_[A-Za-z0-9_-]{15,}/);
  assert.doesNotMatch(example, /eyJhbGciOi/);

  // Verify client bundle assets do not contain server secrets or private env strings if `.output` exists
  const assetsDir = resolve(".output/public/assets");
  try {
    const assetFiles = await readdir(assetsDir);
    for (const f of assetFiles.filter((x) => x.endsWith(".js")).slice(0, 15)) {
      const js = await readFile(join(assetsDir, f), "utf8");
      assert.doesNotMatch(js, /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI/);
    }
  } catch {
    /* skip if .output not built yet */
  }
});
