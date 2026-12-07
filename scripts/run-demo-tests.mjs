#!/usr/bin/env node
// Runs tests/demos/** with Node's built-in test runner + tsx (TS/TSX). Uses tsconfig.demos.json so the JSX transform
// does not depend on the app's own tsconfig. Cross-platform (no `VAR=x cmd` shell syntax).
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const r = spawnSync(
  process.execPath,
  [
    "--import",
    "tsx",
    "--test",
    "tests/demos/**/*.test.{mjs,ts,tsx}",
    ...process.argv.slice(2),
  ],
  {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      TSX_TSCONFIG_PATH: join(root, "tsconfig.demos.json"),
    },
  },
);
process.exit(r.status ?? 1);
