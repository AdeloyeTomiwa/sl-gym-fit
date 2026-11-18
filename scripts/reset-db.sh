#!/usr/bin/env bash
set -euo pipefail

docker compose down -v
docker compose up -d mysql redis

echo "Database and Redis reset complete"
