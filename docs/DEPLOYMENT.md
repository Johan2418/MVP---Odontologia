# Despliegue, Backups y Recuperación

## Entornos

- **Desarrollo**: contenedor PostgreSQL local (docker-compose) + `npm run dev`.
- **Producción**: servidor Node (VPS/container) + PostgreSQL gestionado o propio.

## Variables de entorno (producción)

| Variable                  | Descripción                                            |
| ------------------------- | ------------------------------------------------------ |
| `DATABASE_URL`            | Cadena de conexión PostgreSQL                          |
| `AUTH_SECRET`             | Secreto para firmar tokens (generar aleatorio de 32+ bytes) |
| `NEXT_PUBLIC_APP_URL`     | URL pública de la app                                  |
| `SESSION_TTL_HOURS`       | Duración de sesión (horas)                             |
| `NOTIFICATION_PROVIDER`   | `log` (dev) o `smtp` (producción)                      |
| `SMTP_HOST/PORT/USER/PASSWORD/FROM` | Solo si `NOTIFICATION_PROVIDER=smtp`           |

Generar secreto:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Despliegue (producción)

```bash
npm ci
npx prisma migrate deploy     # aplicar migraciones (no usar migrate dev en prod)
npx prisma generate           # generar cliente
npm run build
npm start                     # servidor (o `next start`)
```

Recomendado detrás de un proxy reverso (Nginx/Caddy) con TLS. Para contenedores:

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Backups de la base de datos

Estrategia recomendada (PostgreSQL nativo):

- **Diario completo** (retención 14 días) + **WAL** para point-in-time (si el hosting
  lo permite), o backups completos cada 6 h con retención de 7 días.

Scripts incluidos en el repositorio (`scripts/`):

```bash
# Backup (comprimido, consistente) — requiere pg_dump en el PATH
DATABASE_URL="postgresql://usuario:pass@host:5432/dental_clinic" ./scripts/backup.sh

# Variables opcionales
BACKUP_DIR="/ruta/de/backups"       # por defecto ./backups
RETENTION_DAYS=14                   # retención de backups diarios

# Restaurar un backup
DATABASE_URL="postgresql://usuario:pass@host:5432/dental_clinic" \
  ./scripts/restore.sh backups/backup_2026-08-21_030000.dump
```

Equivalente manual con `pg_dump`:

```bash
pg_dump "postgresql://usuario:pass@host:5432/dental_clinic" -Fc -f backup_$(date +%F).dump
pg_restore --clean --if-exists -d dental_clinic backup_$(date +%F).dump
```

En el contenedor de desarrollo:

```bash
docker exec dental-clinic-postgres pg_dump -U dental -Fc dental_clinic > backup.dump
```

### Archivos adjuntos (Fase 6)

Los documentos clínicos se almacenarán en almacenamiento privado (volumen/bucket
privado). Estrategia: copia incremental diaria + retención mensual; el backup de BD
guarda solo los `storageKey` (metadatos).

## Recuperación ante desastres

1. **Restaurar BD**: ejecutar `pg_restore` (arriba) contra una instancia nueva.
2. **Verificar integridad**: `npx prisma migrate status` debe decir "database up to date";
   ejecutar `npm test` y `npm run typecheck` para validar consistencia.
3. **Restaurar archivos** (Fase 6): copiar el volumen/bucket de vuelta usando los
   `storageKey` guardados.
4. **Reanudar servicio**: `npm start`; probar login, dashboard y un pago de prueba.

## Automatización

- Cron diario para `pg_dump` + copia a almacenamiento externo (S3/otro host).
  Ejemplo de crontab (02:00, diario):

  ```cron
  0 2 * * * DATABASE_URL="postgresql://usuario:pass@host:5432/dental_clinic" BACKUP_DIR="/var/backups/dental" /app/scripts/backup.sh >> /var/log/dental-backup.log 2>&1
  ```

- Alertas si el backup no se genera o el servicio cae (uptime check).
- Retención: 14 días diarios + 6 mensuales (ajustar según política de la clínica).

> Esta guía se debe adaptar al país de operación y a la política interna de la clínica
> (protección de datos, tiempo de retención de historias clínicas, etc.).
