# so_long (2D Tile Game)

2D tile-grid maze adventure ported from Omar's 42 C/MiniLibX [so_long](https://github.com/0xakhii/42-cursus/tree/main/so_long) project to C++17 + SDL2 → WebAssembly.

- `src/game.hpp` — `.ber` level loader, dual flood-fill solvability check (`path.c`), and tile movement rules (`p_move.c`)
- `src/main.cpp` — SDL2 responsive grid renderer, HUD move/coin counters, and keyboard/pointer controls
- `tests/game_test.cpp` — native C++ unit tests

## Build

```bash
source ~/emsdk/emsdk_env.sh
./build-browser.sh --test
```
