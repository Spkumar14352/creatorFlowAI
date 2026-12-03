// Captures the original Error out-of-band so server.ts can recover the stack
// when h3 has already swallowed the throw into a generic 500 Response.
import { defaultErrorIntelligenceRegistry } from "./production/error-intelligence";

let lastCapturedError: { error: unknown; at: number } | undefined;
const TTL_MS = 5_000;

function record(error: unknown, category: "browser_exception" | "server_config" = "browser_exception") {
  lastCapturedError = { error, at: Date.now() };
  const route =
    typeof window !== "undefined" && window.location?.pathname
      ? window.location.pathname
      : "/runtime";
  const msg = error instanceof Error ? error.message : String(error ?? "Unknown runtime error");
  defaultErrorIntelligenceRegistry.recordError({
    category,
    affectedRoute: route,
    affectedFeature: "runtime",
    message: msg,
    environment: typeof process !== "undefined" && process.env?.VERCEL ? "production" : "local",
  });
}

if (typeof globalThis.addEventListener === "function") {
  globalThis.addEventListener("error", (event) => record((event as ErrorEvent).error ?? event));
  globalThis.addEventListener("unhandledrejection", (event) =>
    record((event as PromiseRejectionEvent).reason),
  );
}

export function consumeLastCapturedError(): unknown {
  if (!lastCapturedError) return undefined;
  if (Date.now() - lastCapturedError.at > TTL_MS) {
    lastCapturedError = undefined;
    return undefined;
  }
  const { error } = lastCapturedError;
  lastCapturedError = undefined;
  return error;
}
