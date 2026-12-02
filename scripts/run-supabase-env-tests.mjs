import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const loaderUrl = pathToFileURL(resolve(process.cwd(), "scripts/ts-alias-loader.mjs")).href;
const registerArg = `data:text/javascript,import { register } from 'node:module'; register(${JSON.stringify(loaderUrl)}, import.meta.url);`;

const res = spawnSync(
  process.execPath,
  [
    "--experimental-strip-types",
    "--import",
    registerArg,
    "--test",
    "--test-reporter=spec",
    "tests/phase05/supabase-env-security.test.ts",
    "tests/phase05/phase05-engines.test.ts",
  ],
  { stdio: "inherit" },
);

process.exitCode = res.status ?? 1;
