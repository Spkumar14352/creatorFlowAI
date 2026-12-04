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
    "tests/phase03/production-foundation.test.ts",
    "tests/phase04/studios.test.ts",
    "tests/phase05/phase05-engines.test.ts",
    "tests/phase05/supabase-env-security.test.ts",
    "tests/phase06/phase06-native-engines.test.ts",
    "tests/phase06/phase06-ollama-real-inference.test.ts",
    "tests/phase06/phase06a-api-first.test.ts",
    "tests/phase07/phase07-ecosystem.test.ts",
    "tests/phase08/phase08-ecosystem.test.ts",
    "tests/phase09/phase09-commercial.test.ts",
    "tests/phase10/phase10-launch-readiness.test.ts",
    "tests/phase11/phase11-public-experience.test.ts",
    "tests/phase12/phase12-readiness.test.ts",
    "tests/phase13/phase13-optimization.test.ts",
    "tests/phase14/phase14-growth.test.ts",
    "tests/phase15/phase15-automation.test.ts",
    "tests/phase16/phase16-cost-optimization.test.ts",
    "tests/phase17/phase17-enterprise.test.ts",
    "tests/phase18/phase18-platform-scale.test.ts",
  ],
  { stdio: "inherit" },
);

process.exitCode = res.status ?? 1;
