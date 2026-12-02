/**
 * Environment diagnostics & safe error messaging for Supabase clients.
 *
 * Security & UX rules:
 *  - Never include secret values in thrown errors or console logs.
 *  - Log detailed missing variable names cleanly to server console (`console.error`).
 *  - Return actionable file guidance (`.env.local` / Vercel env settings) in
 *    development, and a safe generic availability message to customers in production.
 */

export function isLocalDevelopmentRuntime(): boolean {
  const metaEnv = (import.meta as unknown as { env?: { DEV?: boolean; MODE?: string } }).env;
  if (typeof process !== "undefined" && process.env) {
    if (process.env.VERCEL_ENV === "production") return false;
    if (process.env.NODE_ENV === "production" && !metaEnv?.DEV) return false;
    return true;
  }
  return Boolean(metaEnv?.DEV);
}

export function createMissingSupabaseEnvError(
  missing: string[],
  runtime: "browser" | "server",
): Error {
  const isVercel = typeof process !== "undefined" && Boolean(process.env?.VERCEL);
  const devRuntime = isLocalDevelopmentRuntime();
  const varList = missing.join(", ");

  const serverGuidance = isVercel
    ? `Configure ${varList} in Vercel -> Project Settings -> Environment Variables (never prefix server secrets with VITE_), then redeploy.`
    : `Add ${varList} to your local .env.local file (for server-only keys like SUPABASE_SERVICE_ROLE_KEY) or .env, then restart the dev server.`;

  const diagnostic = `[Supabase:${runtime}] Missing required environment variable(s): ${varList}. ${serverGuidance}`;
  console.error(diagnostic);

  if (runtime === "browser") {
    if (devRuntime) {
      return new Error(
        `Supabase browser configuration missing (${varList}). Ensure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are set in .env or .env.local and restart Vite.`,
      );
    }
    return new Error("Application configuration unavailable. Please try again shortly.");
  }

  if (devRuntime) {
    return new Error(
      `Missing Supabase server variable(s): ${varList}. ${serverGuidance}`,
    );
  }

  // Production customer-facing error: hide internal secret/env variable details.
  return new Error(
    "This service is temporarily unavailable due to a server configuration issue. Please try again later.",
  );
}
