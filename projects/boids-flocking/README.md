# Boids flocking

Real-time flocking simulation: C++17 + SDL2 → WebAssembly (Emscripten).

- `src/flock.hpp` — simulation core (header-only, no SDL/Emscripten; uniform-grid neighbour search)
- `src/main.cpp` — SDL2 renderer + browser glue (`demo_pointer`, `demo_action`)
- `tests/flock_test.cpp` — native tests (invariants, robustness to bad `dt`, determinism, pointer behaviour)
- `screenshots/poster.svg` — generated from a real run: `build/native/flock_test --svg screenshots/poster.svg`

## Build

Toolchain pins live in [`../_shared/toolchain.env`](../_shared/toolchain.env) (Emscripten **4.0.9**, which fetches its own SDL2 port, release-2.32.0).

```bash
source /path/to/emsdk/emsdk_env.sh
./build-browser.sh --test      # native unit tests, then the wasm build
./build-browser.sh --debug     # unoptimised build with assertions
```

Output → `public/` (`index.html`, `boids-flocking.js`, `boids-flocking.wasm`, `host.js`, `host.css`, `build-info.json`).
The build prints raw / gzip / brotli sizes for the initial load.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Move: boids avoid the cursor. Hold left button: attract |
| Touch | Touch and hold: attract |
| Keyboard (canvas focused) | `R` reset · `+` / `-` add/remove 250 boids · `Esc` back to controls |
| Buttons | Pause, Reset, More/Fewer boids, Fullscreen |

## Notes

The canvas pixel size is owned by `host.js` (ResizeObserver, DPR capped at 2). `main.cpp` reads it every frame with
`emscripten_get_canvas_element_size` and resizes the SDL window to match; pointer coordinates are computed in JS in canvas
pixels, so no SDL coordinate scaling is involved.
