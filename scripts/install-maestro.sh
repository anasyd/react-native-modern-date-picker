#!/usr/bin/env bash
set -euo pipefail

install_dir="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/picker-maestro-2.13.0"
mkdir -p "$install_dir"
curl --fail --silent --show-error --location --retry 3 \
  https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.13.0/maestro.zip \
  --output "$install_dir/maestro.zip"
(
  cd "$install_dir"
  echo 'ccc536679ed35e3a84b7e9e5c364f2371204c291fb331fec8c00e3e496dda5ff  maestro.zip' | shasum -a 256 -c
  unzip -oq maestro.zip
)
if [[ -n "${GITHUB_PATH:-}" ]]; then
  echo "$install_dir/maestro/bin" >> "$GITHUB_PATH"
else
  printf '%s\n' "$install_dir/maestro/bin"
fi
