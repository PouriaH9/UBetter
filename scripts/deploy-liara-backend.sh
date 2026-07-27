#!/usr/bin/env bash
set -euo pipefail

# Deploy Medusa backend to Liara and bootstrap admin user.
# Prereqs: Liara PostgreSQL + Redis apps, `npx @liara/cli login`
#
# Usage:
#   export LIARA_API_TOKEN=...   # optional if already logged in
#   ./scripts/deploy-liara-backend.sh

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND="$ROOT/backend"

ADMIN_EMAIL="${ADMIN_EMAIL:-admin@ubetterenergy.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-UbetterDemo2026!}"
LIARA_APP="${LIARA_APP:-ubetter-api}"
STOREFRONT_URL="${STOREFRONT_URL:-https://ubetter.liara.run}"
BACKEND_URL="${BACKEND_URL:-https://${LIARA_APP}.liara.run}"

echo "Deploying Medusa backend to Liara app: ${LIARA_APP}"
echo "Admin email: ${ADMIN_EMAIL}"
echo "Admin password: ${ADMIN_PASSWORD}"
echo "Backend URL: ${BACKEND_URL}"
echo ""
echo "Set these env vars in Liara console for app '${LIARA_APP}':"
cat <<EOF
DATABASE_URL=<your-liara-postgres-connection-string>
REDIS_URL=<your-liara-redis-connection-string>
JWT_SECRET=<random-64-chars>
COOKIE_SECRET=<random-64-chars>
STORE_CORS=${STOREFRONT_URL},https://ubetterenergy.com,https://www.ubetterenergy.com
ADMIN_CORS=${BACKEND_URL}
AUTH_CORS=${STOREFRONT_URL},${BACKEND_URL},https://ubetterenergy.com,https://www.ubetterenergy.com
STOREFRONT_URL=${STOREFRONT_URL}
MEDUSA_BACKEND_URL=${BACKEND_URL}
WORKER_MODE=shared
ZARINPAL_SANDBOX=true
ADMIN_EMAIL=${ADMIN_EMAIL}
ADMIN_PASSWORD=${ADMIN_PASSWORD}
CREATE_ADMIN=true
RUN_SEED=true
EOF
echo ""
read -r -p "Press Enter after env vars are saved in Liara, or Ctrl+C to abort..."

cd "$BACKEND"
npx --yes @liara/cli@latest deploy --app "$LIARA_APP" --port 9000 --platform docker

echo ""
echo "Done. Admin login:"
echo "  URL: ${BACKEND_URL}/app"
echo "  Email: ${ADMIN_EMAIL}"
echo "  Password: ${ADMIN_PASSWORD}"
echo ""
echo "Update storefront Liara app env:"
echo "  NEXT_PUBLIC_MEDUSA_URL=${BACKEND_URL}"
