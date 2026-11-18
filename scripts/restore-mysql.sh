#!/usr/bin/env sh
set -eu

: "${1:?Usage: restore-mysql.sh BACKUP.sql.gz}"
: "${MYSQL_HOST:?MYSQL_HOST is required}"
: "${MYSQL_DATABASE:?MYSQL_DATABASE is required}"
: "${MYSQL_USER:?MYSQL_USER is required}"
: "${MYSQL_PASSWORD:?MYSQL_PASSWORD is required}"

backup_file="$1"
gzip -t "$backup_file"
gzip -dc "$backup_file" | MYSQL_PWD="$MYSQL_PASSWORD" mysql \
  --host="$MYSQL_HOST" \
  --port="${MYSQL_PORT:-3306}" \
  --user="$MYSQL_USER" \
  "$MYSQL_DATABASE"
