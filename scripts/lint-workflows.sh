#!/usr/bin/env bash
set -euo pipefail

bin_dir="$(mktemp -d)"
trap 'rm -rf "$bin_dir"' EXIT
GOBIN="$bin_dir" go install github.com/rhysd/actionlint/cmd/actionlint@v1.7.12
"$bin_dir/actionlint"
