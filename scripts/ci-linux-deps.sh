#!/usr/bin/env bash
# Install Linux desktop build/test dependencies with retries and cache busting
# so transient Ubuntu mirror/CDN sync mismatches do not fail CI jobs.
set -euo pipefail

mkdir -p /tmp/apt-cache/partial
sudo rm -f /etc/apt/apt.conf.d/docker-clean

PACKAGES=(
  libwebkit2gtk-4.1-dev
  build-essential
  clang
  lld
  curl
  wget
  file
  libxdo-dev
  libssl-dev
  libayatana-appindicator3-dev
  librsvg2-dev
  patchelf
)

ok=0
for attempt in 1 2 3 4; do
  opts=(
    -o Acquire::Retries=5
    -o Acquire::http::No-Cache=true
    -o Acquire::https::No-Cache=true
    -o Acquire::http::Pipeline-Depth=0
  )
  # On retries, prefer gzip indexes in case an edge mirror is mid-sync on .xz files.
  if [ "$attempt" -gt 1 ]; then
    opts+=(-o Acquire::CompressionTypes::Order::=gz)
  fi

  if sudo apt-get update "${opts[@]}" \
    && sudo apt-get install -y --no-install-recommends \
      -o Acquire::Retries=5 \
      -o Dir::Cache::Archives=/tmp/apt-cache \
      "${PACKAGES[@]}"; then
    ok=1
    break
  fi

  echo "apt attempt $attempt failed; clearing apt lists and retrying..." >&2
  sudo rm -rf /var/lib/apt/lists/*
  if [ "$attempt" -lt 4 ]; then
    sleep $((attempt * 5))
  fi
done

sudo rm -rf /tmp/apt-cache/partial /tmp/apt-cache/lock
[ "$ok" -eq 1 ]
