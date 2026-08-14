#!/usr/bin/env bash
# Runs Medusa migrations against the VPS database from this Mac.
#
# Why not run them on the VPS? Medusa 2.16's migration runner deadlocks in
# Docker: modules-sdk holds the only connection of a `pool: {min:1, max:1}`
# knex instance inside `pg_advisory_xact_lock`, then the per-module migration
# waits for a connection from that same pool. It hangs with no error.
# Upstream: https://github.com/medusajs/medusa/issues/16011
#
# Usage: ./deploy/migrate-via-tunnel.sh [migrate|seed|admin]   (default: migrate)
set -euo pipefail

VPS="root@46.34.163.198"
PG_CONTAINER_IP="$(ssh "$VPS" "docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' ubetter-postgres-1")"
LOCAL_PORT=55432
ACTION="${1:-migrate}"

PGPASS="$(grep '^POSTGRES_PASSWORD=' "$(dirname "$0")/.env.vps" | cut -d= -f2-)"
[ -n "$PGPASS" ] || { echo "POSTGRES_PASSWORD not found in deploy/.env.vps"; exit 1; }

cleanup() { pkill -f "$LOCAL_PORT:$PG_CONTAINER_IP:5432" 2>/dev/null || true; }
trap cleanup EXIT
cleanup

echo "==> Tunneling localhost:$LOCAL_PORT -> $PG_CONTAINER_IP:5432 on $VPS"
ssh -f -N -L "$LOCAL_PORT:$PG_CONTAINER_IP:5432" "$VPS"
sleep 2

cd "$(dirname "$0")/../backend"
export DATABASE_URL="postgres://medusa:$PGPASS@127.0.0.1:$LOCAL_PORT/medusa"
export REDIS_URL=""
export NODE_ENV=production

case "$ACTION" in
  migrate) npx medusa db:migrate ;;
  seed)    npm run seed:ubetter ;;
  admin)   npx medusa user -e admin@ubetterenergy.com -p 'Ubetter#20' ;;
  *) echo "Unknown action: $ACTION"; exit 1 ;;
esac

echo "==> Done."
