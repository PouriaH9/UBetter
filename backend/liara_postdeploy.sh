#!/bin/sh

export PORT="${PORT:-9000}"
MIGRATION_MARKER="/app/uploads/.migrations_done"
SEED_MARKER="/app/uploads/.seed_done"
ADMIN_MARKER="/app/uploads/.admin_done"
RUN_MODE="${RUN_MODE:-bootstrap}"

echo "=== UBetter API startup (mode: ${RUN_MODE}) ==="
echo "NODE_ENV=${NODE_ENV:-unset} PORT=${PORT}"

start_health_stub() {
  node -e '
const http = require("http");
const port = Number(process.env.PORT || 9000);
const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("OK");
    return;
  }
  res.writeHead(503, { "Content-Type": "text/plain" });
  res.end("Starting");
});
server.listen(port, "0.0.0.0", () => {
  console.log("Health stub listening on " + port);
});
' &
  HEALTH_STUB_PID=$!
}

stop_health_stub() {
  if [ -n "${HEALTH_STUB_PID:-}" ]; then
    kill "$HEALTH_STUB_PID" 2>/dev/null || true
    wait "$HEALTH_STUB_PID" 2>/dev/null || true
  fi
}

run_migrations() {
  if [ "${MIGRATE_ON_DEPLOY:-true}" != "true" ] || [ -f "$MIGRATION_MARKER" ]; then
    echo "Skipping migrations."
    return 0
  fi

  echo "Running migrations..."
  if npx medusa db:migrate > /app/uploads/migrate.log 2>&1; then
    echo "Migrations complete."
    touch "$MIGRATION_MARKER"
    return 0
  fi

  echo "Migration failed:"
  tail -30 /app/uploads/migrate.log 2>/dev/null || true
  return 1
}

run_seed_and_admin() {
  if [ "${SEED_ON_DEPLOY:-false}" = "true" ] && [ ! -f "$SEED_MARKER" ] && [ -f "$MIGRATION_MARKER" ]; then
    echo "Seeding store data..."
    if npm run seed:ubetter; then
      touch "$SEED_MARKER"
    fi
  fi

  if [ -n "${ADMIN_EMAIL:-}" ] && [ -n "${ADMIN_PASSWORD:-}" ] && [ ! -f "$ADMIN_MARKER" ] && [ -f "$MIGRATION_MARKER" ]; then
    echo "Ensuring admin user ${ADMIN_EMAIL}..."
    if npx medusa user -e "${ADMIN_EMAIL}" -p "${ADMIN_PASSWORD}"; then
      touch "$ADMIN_MARKER"
    fi
  fi
}

if [ "${FORCE_RESET:-false}" = "true" ]; then
  echo "Force reset: clearing deploy markers..."
  rm -f "$MIGRATION_MARKER" "$SEED_MARKER" "$ADMIN_MARKER"
fi

case "$RUN_MODE" in
  migrate)
    start_health_stub
    run_migrations || exit 1
    run_seed_and_admin
    echo "Migrate mode complete."
    wait
    ;;
  hold)
    start_health_stub
    echo "Hold mode — ready for shell commands."
    wait
    ;;
  start)
    echo "Starting Medusa on port ${PORT}..."
    exec npx medusa start
    ;;
  *)
    start_health_stub
    run_migrations || true
    run_seed_and_admin
    stop_health_stub
    echo "Starting Medusa on port ${PORT}..."
    exec npx medusa start
    ;;
esac
