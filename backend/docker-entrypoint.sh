#!/bin/sh
set -e

echo "[entrypoint] Running database migrations..."
npx medusa db:migrate

if [ "${RUN_SEED:-true}" = "true" ]; then
  echo "[entrypoint] Seeding UBetter catalog..."
  npm run seed:ubetter || echo "[entrypoint] Seed skipped or already applied."
fi

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@ubetterenergy.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-UbetterDemo2026!}"

if [ "${CREATE_ADMIN:-true}" = "true" ]; then
  echo "[entrypoint] Ensuring admin user exists for ${ADMIN_EMAIL}..."
  if npx medusa user -e "$ADMIN_EMAIL" -p "$ADMIN_PASSWORD"; then
    echo "[entrypoint] Admin user ready."
  else
    echo "[entrypoint] Admin user may already exist; continuing."
  fi
fi

echo "[entrypoint] Starting Medusa server..."
exec npx medusa start
