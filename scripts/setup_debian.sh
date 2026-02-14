#!/usr/bin/env bash
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -y
sudo apt-get install -y chromium ca-certificates fonts-noto-cjk python3-pil

echo "[ok] chromium path: $(command -v chromium || true)"
echo "[ok] install complete"
