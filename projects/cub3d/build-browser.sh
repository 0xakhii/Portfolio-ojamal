#!/usr/bin/env bash
# Build this demo for the browser. Options: --test (native unit tests first), --debug
set -euo pipefail
cd "$(dirname "$0")"
source ../_shared/build-lib.sh
pf_build_project "$@"
