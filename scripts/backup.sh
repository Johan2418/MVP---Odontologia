#!/usr/bin/env bash
set -euo pipefail

# Backup comprimido y consistente de PostgreSQL (formato custom de pg_dump).
# Uso:   DATABASE_URL=... BACKUP_DIR=/ruta RETENTION_DAYS=14 ./scripts/backup.sh
# Requisitos: pg_dump en el PATH (paquete postgresql-client).

DATABASE_URL="${DATABASE_URL:?DATABASE_URL no está configurada}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date +%F_%H%M%S)"
OUTPUT="$BACKUP_DIR/backup_${TIMESTAMP}.dump"

echo "Generando backup en $OUTPUT ..."
pg_dump "$DATABASE_URL" -Fc -f "$OUTPUT"

# Retención: elimina backups diarios más antiguos que RETENTION_DAYS.
find "$BACKUP_DIR" -name 'backup_*.dump' -mtime +"$RETENTION_DAYS" -delete

echo "Backup completado: $OUTPUT"
