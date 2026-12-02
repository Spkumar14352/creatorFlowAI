import { existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, resolve as pathResolve } from "node:path";

const srcRoot = pathResolve(process.cwd(), "src");

function resolveTsFile(candidatePath) {
  if (existsSync(candidatePath) && statSync(candidatePath).isFile()) return candidatePath;
  if (existsSync(`${candidatePath}.ts`)) return `${candidatePath}.ts`;
  if (existsSync(`${candidatePath}.tsx`)) return `${candidatePath}.tsx`;
  if (existsSync(join(candidatePath, "index.ts"))) return join(candidatePath, "index.ts");
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const abs = resolveTsFile(join(srcRoot, specifier.slice(2)));
    if (abs) {
      return { url: pathToFileURL(abs).href, shortCircuit: true };
    }
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const parentDir = dirname(fileURLToPath(context.parentURL));
    const abs = resolveTsFile(pathResolve(parentDir, specifier));
    if (abs) {
      return { url: pathToFileURL(abs).href, shortCircuit: true };
    }
  }
  return nextResolve(specifier, context);
}

const ASSET_EXTS = [".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif", ".css"];

export async function load(url, context, nextLoad) {
  if (ASSET_EXTS.some((ext) => url.toLowerCase().endsWith(ext))) {
    return {
      format: "module",
      shortCircuit: true,
      source: `export default ${JSON.stringify(url)};`,
    };
  }
  return nextLoad(url, context);
}
