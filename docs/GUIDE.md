# WebAssembly demos — guide

Browser demos for C/C++ projects, built ahead of time with Emscripten and shown in the portfolio under `/demos`.

## 1. How it fits together

```text
projects/<slug>/      source + build for ONE demo     -> public/ (index.html, <slug>.js, <slug>.wasm, host.js, host.css, build-info.json)
projects/_shared/     toolchain pin, CMake helper, HTML shell, host.js (UI + pause/resize/pointer), build-lib.sh
scripts/              validate, sync, serve, build-all, build-info, run-demo-tests
public/wasm/<slug>/   what the site serves (copied by `npm run demos:sync`)
src/features/demos/   React catalog, detail page, iframe component, origin allow-list
src/routes/           /demos and /demos/$slug
```

Nothing is compiled in production. Demos are static files.

## 2. One-time setup

```bash
# Toolchain (versions are pinned in projects/_shared/toolchain.env)
git clone https://github.com/emscripten-core/emsdk ~/emsdk
~/emsdk/emsdk install 4.0.9 && ~/emsdk/emsdk activate 4.0.9
# CMake >= 3.20 and Node >= 20 are also required

# Repo
npm install      # after merging docs/package-json-additions.json into package.json
```

Every shell that builds demos needs: `source ~/emsdk/emsdk_env.sh`

## 3. Daily commands

| Command | What it does |
| --- | --- |
| `npm run demos:validate` | Schema and required-file check for every `project.json` |
| `npm run demos:build` | Native C++ tests, then wasm build of every project, with a size report |
| `./projects/<slug>/build-browser.sh --test` | Same, for one project (`--debug` for an unoptimised build) |
| `npm run demos:sync` | Copy builds into `public/wasm/`, screenshots into `public/demo-media/`, regenerate the catalog |
| `npm run demos:serve` | Standalone demo server on `:8123` with production CSP and MIME types |
| `npm run test:demos` | Node unit/integration tests (metadata, security, React rendering, `host.js`) |
| `npm run typecheck:demos` | Strict `tsc` on the demo code |
| `npm run test:e2e` | Playwright: Chromium, Firefox, mobile Chromium |
| `npm run build:prod` | `demos:sync` then your normal site build |

## 4. Testing checklist

```bash
npm run demos:validate && npm run test:demos && npm run typecheck:demos   # no emsdk needed
npm run demos:build && npm run demos:sync
npm run demos:serve   # open http://127.0.0.1:8123/wasm/<slug>/ and try the demo by hand
npm run dev           # open /demos, run each demo, check on your phone too
npx playwright install --with-deps chromium firefox && npm run test:e2e
```

By-hand checks for every demo:

- Renders, animates, responds to mouse, touch and keyboard
- Pause, Fullscreen and any action buttons work; `Esc` leaves the canvas
- Resizing the window keeps the canvas correct
- No `.wasm` request until you press **Run demo**
- Scrolling it off-screen pauses it; **Stop demo** removes the iframe
- Broken or unsupported browser shows the fallback image, not a blank box

## 5. Adding a project (manual)

1. `cp -r projects/expr-calc projects/<slug>` (console demo) or `projects/boids-flocking` (graphics demo)
2. Replace `src/`, `tests/`, and rename the target and title in `CMakeLists.txt`
3. Edit `project.json` (all fields are required; see `projects/project.schema.json`). `name` must equal the folder name; `route` must be `/demos/<slug>`
4. Add `screenshots/poster.svg` (or `png`/`webp`) and reference it in `project.json`
5. `./projects/<slug>/build-browser.sh --test && npm run demos:validate && npm run demos:sync && npm run test:demos`
6. Update the card count in the e2e catalog test if you assert the card count

Choosing the mode in `portfolio_wasm_target(...)`:

- `MODE canvas SDL2 REQUIRES_WEBGL` for graphics. The page owns the canvas size; read it each frame with `emscripten_get_canvas_element_size("#canvas", &w, &h)`
- `MODE console CLI_EXPORT my_fn` for text programs. Export `const char* my_fn(const char*)` with `EMSCRIPTEN_KEEPALIVE`
- Optional exports: `demo_pointer(float x, float y, int pressed)`, `demo_action(int id)`, `demo_resize(int w, int h)`. Pause is provided for `emscripten_set_main_loop` demos by `portfolio_host.h`
- Assets: `ASSETS_DIR "${CMAKE_CURRENT_SOURCE_DIR}/assets"`, mounted at `/assets`, loaded with relative paths

## 6. What can and cannot be ported

| Works | Needs a rewrite | Does not belong in a browser demo |
| --- | --- | --- |
| Pure computation, parsers, algorithms, simulations | Windowing/graphics through MiniLibX, X11, OpenGL desktop: port to SDL2 or WebGL | Servers, sockets (`socket`, `bind`, `accept`), IRC/HTTP servers |
| `stdin`/`stdout` programs (wrap in a function, use console mode) | Blocking `read()` or `getline` loops: turn into a function called per line | `fork`/`exec`/pipes (shells), signals |
| Single-threaded games with a main loop | Busy `while(1)` loops: move the body into `emscripten_set_main_loop` | Multi-threaded programs (pthreads need COOP/COEP headers, not set up here) |

Rule: **never fake it.** If a project cannot run honestly in a browser, show a screenshot or recorded video in the catalog (or native showcase) instead of a broken demo.

## 7. Deployment

See `docs/INTEGRATION.md` for Vercel, Nginx and GitHub Pages headers, the `/Portfolio-ojamal/` base path, and the separate demo-origin setup.

## 8. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `emcc not found` | `source ~/emsdk/emsdk_env.sh` in this shell |
| `emcc X found, but this repo pins 4.0.9` | `emsdk install 4.0.9 && emsdk activate 4.0.9`, or `PF_ALLOW_EMSCRIPTEN_MISMATCH=1` |
| `wasm-opt: unknown option` / binaryen version warning | Mixed toolchain (for example a distro Emscripten with an older Binaryen). Use `emsdk` |
| First SDL2 build is slow or fails to download | Emscripten fetches the SDL2 port from `github.com` once and caches it. Check network and proxy |
| `not built` from `demos:sync` | Run the project's `build-browser.sh` first |
| Test `catalog.generated.json is in sync` fails | Run `npm run demos:sync` and commit the result |
| Pause button does nothing | The demo must use `emscripten_set_main_loop` and include `portfolio_host.h` in exactly one source file |
| Blank iframe, console shows CSP errors | A demo tried to load something off-origin or use inline script/eval. Keep everything relative and external |
| Demo not found for a valid slug | Re-run `demos:sync`; check the route file and your generated `routeTree.gen.ts` |
| Iframe refuses to load on the live site | Your site CSP needs `frame-src 'self'` (or the demo origin); the demo origin needs `frame-ancestors` for your site |
| Fullscreen button missing on iPhone | Safari on iPhone does not support the Fullscreen API on elements; "Open standalone" is the fallback |

## 9. Limits to know about

- Run `npm run test:e2e` across Chromium, Firefox, and mobile Chromium whenever modifying demo shells or host components.
- The iframe sandbox needs `allow-same-origin`; real isolation comes from serving demos on a separate origin.
- Initial load budget: keep each demo under about 1 MiB brotli where possible; the build prints the exact numbers.
