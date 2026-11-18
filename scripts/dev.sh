#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

docker compose up -d mysql redis

# Run backend and frontend in separate terminals in normal development usage.
echo "Start backend: flask --app backend/run.py run"
echo "Start frontend: npm --prefix frontend run dev"
