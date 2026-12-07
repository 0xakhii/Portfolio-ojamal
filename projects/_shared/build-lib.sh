#!/usr/bin/env bash
# Sourced by each project's build-browser.sh.  Usage: pf_build_project [--test] [--debug]
set -euo pipefail

PF_SHARED="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PF_REPO_ROOT="$(cd "$PF_SHARED/../.." && pwd)"
# shellcheck source=toolchain.env
source "$PF_SHARED/toolchain.env"

pf_die() { echo "error: $*" >&2; exit 1; }

pf_require_toolchain() {
  command -v emcc >/dev/null   || pf_die "emcc not found. Install emsdk $EMSCRIPTEN_VERSION and run: source emsdk_env.sh"
  command -v cmake >/dev/null  || pf_die "cmake >= $CMAKE_MIN_VERSION is required"
  command -v node >/dev/null   || pf_die "node >= $NODE_MIN_MAJOR is required (bundled with emsdk)"
  local have; have="$(emcc --version 2>/dev/null | sed -n 1p | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -n1)"
  if [ "$have" != "$EMSCRIPTEN_VERSION" ] && [ "${PF_ALLOW_EMSCRIPTEN_MISMATCH:-0}" != "1" ]; then
    pf_die "emcc $have found, but this repo pins $EMSCRIPTEN_VERSION (set PF_ALLOW_EMSCRIPTEN_MISMATCH=1 to override)"
  fi
}

pf_build_project() {
  local run_tests=0 build_type=Release
  for a in "$@"; do
    case "$a" in
      --test) run_tests=1 ;;
      --debug) build_type=Debug ;;
      *) pf_die "unknown option: $a" ;;
    esac
  done
  local dir slug; dir="$(pwd)"; slug="$(basename "$dir")"

  if [ "$run_tests" = 1 ]; then
    command -v g++ >/dev/null || command -v c++ >/dev/null || pf_die "a native C++ compiler is needed for --test"
    echo "==> [$slug] native unit tests"
    cmake -S . -B build/native -DCMAKE_BUILD_TYPE=Debug >/dev/null
    cmake --build build/native -j >/dev/null
    ctest --test-dir build/native --output-on-failure
  fi

  pf_require_toolchain
  echo "==> [$slug] emscripten $EMSCRIPTEN_VERSION, $build_type"
  rm -rf "$dir/public"; mkdir -p "$dir/public"
  emcmake cmake -S . -B "build/wasm-$build_type" -DCMAKE_BUILD_TYPE="$build_type" >/dev/null
  cmake --build "build/wasm-$build_type" -j
  [ -f "$dir/public/index.html" ] || pf_die "build did not produce public/index.html"
  node "$PF_REPO_ROOT/scripts/build-info.mjs" "$dir/public" "$slug" "$(emcc --version 2>/dev/null | sed -n 1p)" "$build_type"
}
