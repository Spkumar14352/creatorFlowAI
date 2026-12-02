// @lovable.dev/vite-tanstack-config bundles tanstackStart, viteReact, tailwindcss,
// tsConfigPaths, nitro (auto-detecting Vercel on Vercel deploys), VITE_* define
// injection, and dev error loggers. Keep those managed here without duplicating plugins.
//
// `loadLocalServerEnvPlugin` runs strictly in local `vite dev` (`apply: "serve"`) to
// hydrate Node `process.env` from `.env` and `.env.local` for server-only variables
// (e.g. SUPABASE_SERVICE_ROLE_KEY, OPENROUTER_API_KEY) without bundling non-VITE_
// secrets into the browser client.
import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

function loadLocalServerEnvPlugin(): Plugin {
  return {
    name: "creatorflowai:load-server-env-local",
    apply: "serve",
    config(_, { mode }) {
      const loaded = loadEnv(mode, process.cwd(), "");
      for (const [key, value] of Object.entries(loaded)) {
        if (process.env[key] === undefined && value !== "") {
          process.env[key] = value;
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [loadLocalServerEnvPlugin()],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    server: { entry: "server" },
  },
});
