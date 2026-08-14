#!/usr/bin/env bash
# Deploy code changes from this Mac to the VPS.
# Usage: ./deploy/update.sh [frontend|backend|all]   (default: all)
set -euo pipefail

VPS="root@46.34.163.198"
REMOTE="/opt/ubetter"
TARGET="${1:-all}"

echo "==> Syncing source to $VPS:$REMOTE"
rsync -az --delete \
  --exclude '.git' --exclude 'node_modules' --exclude '.next' \
  --exclude 'backend/node_modules' --exclude 'backend/.medusa' \
  --exclude '.vercel' --exclude '.DS_Store' --exclude 'tsconfig.tsbuildinfo' \
  --exclude 'docs' --exclude '.env.local' --exclude 'deploy/.env.vps' \
  --exclude '.env' \
  ./ "$VPS:$REMOTE/"

if [ -f "$(dirname "$0")/.env.vps" ]; then
  echo "==> Syncing env file"
  scp -q "$(dirname "$0")/.env.vps" "$VPS:$REMOTE/.env"
fi

echo "==> Rebuilding: $SERVICES"
ssh "$VPS" "cd $REMOTE && docker compose --env-file .env -f docker-compose.vps.yml build $SERVICES && docker compose --env-file .env -f docker-compose.vps.yml up -d $SERVICES && docker image prune -f >/dev/null"

case "$TARGET" in
  frontend) SERVICES="frontend" ;;
  backend)  SERVICES="backend" ;;
  all)      SERVICES="backend frontend" ;;
  *) echo "Unknown target: $TARGET"; exit 1 ;;
esac

echo "==> Rebuilding: $SERVICES"
ssh "$VPS" "cd $REMOTE && docker compose --env-file .env -f docker-compose.vps.yml build $SERVICES && docker compose --env-file .env -f docker-compose.vps.yml up -d $SERVICES && docker image prune -f >/dev/null"

echo "==> Health"
ssh "$VPS" 'curl -s -o /dev/null -w "backend  /health -> %{http_code}\n" --max-time 20 http://127.0.0.1:9000/health; curl -s -o /dev/null -w "frontend /       -> %{http_code}\n" --max-time 20 http://127.0.0.1:3000/'
