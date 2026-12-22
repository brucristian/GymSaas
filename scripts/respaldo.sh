#!/usr/bin/env bash
# Copia de seguridad de la base de datos con pg_dump (formato comprimido).
#
# Uso:
#   ./scripts/respaldo.sh                 # usa DATABASE_URL de backend/.env
#   DATABASE_URL=postgres://... ./scripts/respaldo.sh   # otra BD (ej. Render)
#
# Guarda en respaldos/gymsaas-AAAAMMDD-HHMMSS.dump y conserva las 14 más
# recientes. Para restaurar:  pg_restore -d <base> respaldos/<archivo>.dump
#
# En producción (Render): los planes pagos de PostgreSQL incluyen backups
# automáticos diarios con restauración a un punto en el tiempo; el plan
# gratuito NO. Mientras estés en plan gratuito, corre este script con la
# "External Database URL" de Render al menos una vez por semana y guarda el
# archivo fuera del servidor (tu computador, Drive, etc.).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${DATABASE_URL:-}" ] && [ -f backend/.env ]; then
  DATABASE_URL="$(grep -E '^DATABASE_URL=' backend/.env | head -1 | cut -d= -f2-)"
fi
[ -n "${DATABASE_URL:-}" ] || { echo "Falta DATABASE_URL (variable o backend/.env)"; exit 1; }
command -v pg_dump >/dev/null || { echo "Instala pg_dump (paquete postgresql-client)"; exit 1; }

mkdir -p respaldos
archivo="respaldos/gymsaas-$(date +%Y%m%d-%H%M%S).dump"
pg_dump --format=custom --no-owner --dbname="$DATABASE_URL" --file="$archivo"
echo "Respaldo creado: $archivo ($(du -h "$archivo" | cut -f1))"

# Conserva solo los 14 respaldos más recientes
ls -t respaldos/gymsaas-*.dump 2>/dev/null | tail -n +15 | xargs -r rm --
