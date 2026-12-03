// Server-side Supabase client with service role / secret key - bypasses RLS.
// Use ONLY for trusted server operations that genuinely require elevated access
// (e.g. service_role credit RPCs, billing webhooks, cron hooks).
// Prefer the authenticated user-scoped client (`context.supabase`) with RLS for normal CRUD.
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { createMissingSupabaseEnvError } from './env-error';

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function createSupabaseAdminClient() {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || metaEnv?.VITE_SUPABASE_URL;
  const legacyServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const newSecretKey = process.env.SUPABASE_SECRET_KEY;
  const resolvedAdminKey = legacyServiceRoleKey || newSecretKey;

  if (!SUPABASE_URL || !resolvedAdminKey) {
    const missing = [
      ...(!SUPABASE_URL ? ['SUPABASE_URL'] : []),
      ...(!resolvedAdminKey ? ['SUPABASE_SERVICE_ROLE_KEY'] : []),
    ];
    throw createMissingSupabaseEnvError(missing, 'server');
  }

  if (!legacyServiceRoleKey && newSecretKey) {
    console.warn(
      '[Supabase:server] Using SUPABASE_SECRET_KEY fallback. Verify compatibility with all database RPCs/Edge Functions or also configure SUPABASE_SERVICE_ROLE_KEY.',
    );
  }

  return createClient<Database>(SUPABASE_URL, resolvedAdminKey, {
    global: {
      fetch: createSupabaseFetch(resolvedAdminKey),
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    }
  });
}

let _supabaseAdmin: ReturnType<typeof createSupabaseAdminClient> | undefined;

// Server-side Supabase client with service role - bypasses RLS
// SECURITY: Only use this for trusted server-side operations, never expose to client code
// Load inside server handlers: const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
// Top-level import is safe only in other .server.ts modules - route files and *.functions.ts ship to the client bundle.
export const supabaseAdmin = new Proxy({} as ReturnType<typeof createSupabaseAdminClient>, {
  get(_, prop, receiver) {
    if (!_supabaseAdmin) _supabaseAdmin = createSupabaseAdminClient();
    return Reflect.get(_supabaseAdmin, prop, receiver);
  },
});
