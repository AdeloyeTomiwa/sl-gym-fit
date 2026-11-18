#!/usr/bin/env sh
set -eu

: "${MYSQL_HOST:?MYSQL_HOST is required}"
: "${MYSQL_DATABASE:?MYSQL_DATABASE is required}"
: "${MYSQL_USER:?MYSQL_USER is required}"
: "${MYSQL_PASSWORD:?MYSQL_PASSWORD is required}"

backup_dir="${BACKUP_DIR:-./backups}"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$backup_dir"
target="$backup_dir/${MYSQL_DATABASE}_${timestamp}.sql.gz"

MYSQL_PWD="$MYSQL_PASSWORD" mysqldump \
  --host="$MYSQL_HOST" \
  --port="${MYSQL_PORT:-3306}" \
  --user="$MYSQL_USER" \
  --single-transaction \
  --no-tablespaces \
  --routines \
  --events \
  --triggers \
  --set-gtid-purged=OFF \
  "$MYSQL_DATABASE" | gzip > "$target"

gzip -t "$target"
printf '%s\n' "$target"
