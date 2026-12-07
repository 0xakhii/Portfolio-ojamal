# Cub3D Raycaster

Wolfenstein-style DDA raycasting engine ported from Omar's 42 C [Cub3d](https://github.com/0xakhii/Cub3d) project to C++17 + SDL2 → WebAssembly.

- `src/raycaster.hpp` — `.cub` map parser, closed-wall flood/neighbor validation, sliding collision, and DDA raycaster (unit-tested natively)
- `src/main.cpp` — procedural directional wall textures, distance fog, 2D minimap with live FOV cone, and SDL2/Emscripten host wiring
- `tests/raycaster_test.cpp` — native C++ tests

## Build

```bash
source ~/emsdk/emsdk_env.sh
./build-browser.sh --test
```

## Controls

| Input | Action |
| --- | --- |
| Keyboard (canvas focused) | `W`/`S` or `Up`/`Down` move · `A`/`D` strafe · `Left`/`Right` or `Q`/`E` rotate · `M` minimap · `N` next map · `R` reset |
| Mouse / Touch | Click/touch and drag to turn and walk |
| Buttons | Pause, Reset, Minimap, Next Map, Turn Left, Turn Right, Fullscreen |
