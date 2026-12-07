#!/usr/bin/env node
// Usage: build-info.mjs <publicDir> <slug> <emccVersionLine> <buildType>
// Writes <publicDir>/build-info.json and prints an initial-load size report.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { gzipSync, brotliCompressSync, constants } from "node:zlib";

const [dir, slug, emccLine = "", buildType = "Release"] = process.argv.slice(2);
if (!dir || !slug) {
  console.error("usage: build-info.mjs <publicDir> <slug> [emcc] [type]");
  process.exit(2);
}

const LOAD_ORDER = [
  "index.html",
  "host.css",
  "host.js",
  `${slug}.js`,
  `${slug}.wasm`,
  `${slug}.data`,
];
const files = [];
for (const name of LOAD_ORDER) {
  let buf;
  try {
    buf = readFileSync(join(dir, name));
  } catch {
    continue;
  }
  files.push({
    name,
    bytes: buf.length,
    sha256: createHash("sha256").update(buf).digest("hex"),
    gzip: gzipSync(buf, { level: 9 }).length,
    brotli: brotliCompressSync(buf, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: 11,
        [constants.BROTLI_PARAM_SIZE_HINT]: buf.length,
      },
    }).length,
  });
}
const sum = (k) => files.reduce((a, f) => a + f[k], 0);
const epoch = process.env.SOURCE_DATE_EPOCH
  ? Number(process.env.SOURCE_DATE_EPOCH) * 1000
  : Date.now();
const info = {
  slug,
  buildType,
  emscripten: (emccLine.match(/\d+\.\d+\.\d+/) || ["unknown"])[0],
  builtAt: new Date(epoch).toISOString(),
  files,
  initialLoad: {
    bytes: sum("bytes"),
    gzip: sum("gzip"),
    brotli: sum("brotli"),
  },
};
writeFileSync(
  join(dir, "build-info.json"),
  JSON.stringify(info, null, 2) + "\n",
);
const kb = (n) => (n / 1024).toFixed(1).padStart(8) + " KiB";
console.log(
  `\n  ${slug} — initial load (${buildType}, emscripten ${info.emscripten})`,
);
console.log(
  "  " +
    "file".padEnd(22) +
    "raw".padStart(12) +
    "gzip".padStart(12) +
    "brotli".padStart(12),
);
for (const f of files)
  console.log(
    "  " + f.name.padEnd(22) + kb(f.bytes) + kb(f.gzip) + kb(f.brotli),
  );
console.log(
  "  " +
    "TOTAL".padEnd(22) +
    kb(sum("bytes")) +
    kb(sum("gzip")) +
    kb(sum("brotli")) +
    "\n",
);
