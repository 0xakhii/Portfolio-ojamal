# projects/ — WebAssembly demo system

One independent, reproducible build per C/C++ project. Browser builds are compiled **ahead of time** and served as static files;
nothing in production compiles or runs arbitrary C/C++.

```
projects/
  project.schema.json        JSON Schema for every project.json (single source of truth, validated with ajv)
  _shared/                   toolchain pin, CMake helper, HTML shell, host.js/host.css, build-lib.sh, portfolio_host.h
  <slug>/
    project.json             metadata (see schema)         src/  assets/  screenshots/  tests/
    CMakeLists.txt           build-browser.sh              README.md
    public/                  build output: index.html, <slug>.js, <slug>.wasm, [<slug>.data], host.js, host.css, build-info.json
```

## Add a project

1. `cp -r projects/expr-calc projects/<slug>` and rename targets/titles in `CMakeLists.txt`.
2. Write `project.json` (validate: `npm run demos:validate`).
3. Pick a mode in `portfolio_wasm_target(...)`: `MODE canvas` (SDL2 / WebGL / Canvas) or `MODE console` (`CLI_EXPORT fn`).
4. Optional exports (see `_shared/portfolio_host.h`): `demo_pointer`, `demo_action`, `demo_resize`. Pause comes for free for
   `emscripten_set_main_loop` demos.
5. `./projects/<slug>/build-browser.sh --test && npm run demos:sync`.

Assets: put files in `assets/` and pass `ASSETS_DIR "${CMAKE_CURRENT_SOURCE_DIR}/assets"` — they are packed into `<slug>.data`
and mounted at `/assets` (use relative paths such as `assets/sprite.png`).

## Rules the shared shell enforces

No inline script/eval (`-sDYNAMIC_EXECUTION=0`), strict CSP, no network beyond same origin, no pthreads (so no COOP/COEP needed).
Porting rule: no Linux terminals, Win32, native sockets, GPU drivers or shared libraries unless explicitly ported.
