#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

python -m pip install -r backend/requirements-dev.txt
npm --prefix frontend install

echo "Setup complete"
