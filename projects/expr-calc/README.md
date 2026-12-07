# Expression calculator

Command-line style C++17 demo. `host.js` renders the terminal; C++ exposes `calc_eval(const char*)`.

- `src/calc.hpp` — header-only recursive-descent evaluator (limits: 256 chars input, depth 48, 64 variables)
- `src/main.cpp` — `calc_eval()` export (state persists between calls)
- `tests/calc_test.cpp` — native tests incl. hostile input

## Build

```bash
source /path/to/emsdk/emsdk_env.sh
./build-browser.sh --test
```

Output → `public/`. Toolchain pins: [`../_shared/toolchain.env`](../_shared/toolchain.env).

## Usage

Type `help`. Examples: `1+2*3`, `r = 4`, `pi * r^2`, `ans * 2`, `vars`, `clear`.
`Up`/`Down` recall history. Output is written with `textContent` (never `innerHTML`).
