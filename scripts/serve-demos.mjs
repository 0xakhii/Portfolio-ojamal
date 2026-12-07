#!/usr/bin/env node
// Local dev server for demos with production-like headers (MIME, CSP). Serves each project's build output directly:
//   http://localhost:8123/wasm/<slug>/   -> projects/<slug>/public/
// Usage: node scripts/serve-demos.mjs [--port 8123] [--host 127.0.0.1] [--frame-ancestors "http://localhost:5173"]
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { PROJECTS_DIR, listProjectDirs } from "./lib/projects.mjs";

const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > -1 ? process.argv[i + 1] : d;
};
const port = Number(arg("port", 8123)),
  host = arg("host", "127.0.0.1");
const ancestors = [
  "'self'",
  ...arg("frame-ancestors", "http://localhost:5173 http://localhost:4173")
    .split(/\s+/)
    .filter(Boolean),
].join(" ");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".data": "application/octet-stream",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".map": "application/json",
};
const CSP = `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors ${ancestors}`;

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  const m = /^\/wasm\/([a-z0-9-]+)\/(.*)$/.exec(
    decodeURIComponent(url.pathname),
  );
  const send = (code, msg) => {
    res.writeHead(code, { "content-type": "text/plain; charset=utf-8" });
    res.end(msg);
  };
  if (url.pathname === "/")
    return send(
      200,
      listProjectDirs()
        .map((s) => `/wasm/${s}/`)
        .join("\n") + "\n",
    );
  if (!m || !listProjectDirs().includes(m[1])) return send(404, "not found");
  const base = join(PROJECTS_DIR, m[1], "public");
  const file = normalize(join(base, m[2] || "index.html"));
  if (file !== base && !file.startsWith(base + sep))
    return send(403, "forbidden"); // no path traversal
  if (!existsSync(file) || !statSync(file).isFile())
    return send(404, "not found (is the demo built?)");
  res.writeHead(200, {
    "content-type": MIME[extname(file)] ?? "application/octet-stream",
    "cache-control": "no-store",
    "content-security-policy": CSP,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin",
    "cross-origin-resource-policy": "cross-origin",
  });
  createReadStream(file).pipe(res);
}).listen(port, host, () =>
  console.log(
    `demo server: http://${host}:${port}/  (frame-ancestors ${ancestors})`,
  ),
);
