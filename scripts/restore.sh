#!/usr/bin/env bash
set -euo pipefail

# Restaura un backup generado por scripts/backup.sh.
# Uso:   DATABASE_URL=... ./scripts/restore.sh backups/backup_YYYY-MM-DD_HHMMSS.dump
# Requisitos: pg_restore en el PATH (paquete postgresql-client).

DATABASE_URL="${DATABASE_URL:?DATABASE_URL no está configurada}"
BACKUP_FILE="${1:?Uso: scripts/restore.sh <backup.dump>}"

if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "No se encontró el archivo: $BACKUP_FILE" >&2
  exit 1
fi

pg_restore --clean --if-exists -d "$DATABASE_URL" "$BACKUP_FILE"

echo "Restauración completada desde: $BACKUP_FILE"
