// Auth helper for raw server routes (src/routes/api/*). Server functions use
// `requireSupabaseAuth` middleware; plain file routes don't go through that
// chain, so they must verify the bearer token themselves. Without this the
// media endpoints could be called by anyone and drain the provider API key.
import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export async function getUserIdFromRequest(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;

  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || metaEnv?.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    metaEnv?.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user.id;
}

export function unauthorized(): Response {
  return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  });
}

/** Constant-time string comparison for webhook & cron secrets (DEF-02 remediation). */
export function timingSafeSecretMatch(given: string | null | undefined, expected: string | null | undefined): boolean {
  if (!given || !expected) return false;
  const a = Buffer.from(given, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
