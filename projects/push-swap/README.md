# push_swap Visualizer

Real-time two-stack sorting visualizer ported from Omar's 42 C [push_swap](https://github.com/0xakhii/42-cursus/tree/main/push_swap) project to C++17 + SDL2 → WebAssembly.

- `src/sorter.hpp` — stack machine (`sa`, `sb`, `ss`, `pa`, `pb`, `ra`, `rb`, `rr`, `rra`, `rrb`, `rrr`) and chunk-range sorting strategy (`ranges 4 / 15 / 40` + max pullback)
- `src/main.cpp` — SDL2 dual-stack rank visualizer with live operation counter & speed control
- `tests/sorter_test.cpp` — native C++ verification on 1–200 elements

## Build

```bash
source ~/emsdk/emsdk_env.sh
./build-browser.sh --test
```
